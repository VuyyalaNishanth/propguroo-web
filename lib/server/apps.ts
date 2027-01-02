/**
 * Keys for the apps PropGuroo connects to. Admin only: callers check the role.
 * Values are encrypted in the database. Only this file reads them back, and only for server code: the
 * panel gets the last 4 characters, and the activity log gets the names of the changed fields.
 */

import { db, decrypt, encrypt } from "./pg";
import type { Staff } from "./staff";

export interface Field {
  key: string;
  label: string;
  /** never shown again after saving */
  secret?: boolean;
  optional?: boolean;
  hint?: string;
  pattern?: RegExp;
}
export interface App {
  id: string;
  name: string;
  use: string;
  /** false = the key can be stored, but nothing in PropGuroo uses it yet */
  live: boolean;
  fields: Field[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN = /^\S{8,}$/;

export const APPS: App[] = [
  {
    id: "email", name: "Email", use: "Sends staff login codes and new enquiries", live: true,
    fields: [
      { key: "host", label: "Mail server", hint: "smtp.example.com", pattern: /^(?=.{4,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/i },
      { key: "port", label: "Port", hint: "465 or 587", pattern: /^(465|587|2525)$/ },
      { key: "user", label: "Login name", hint: "Usually the full email address" },
      { key: "pass", label: "Password", secret: true },
      { key: "from", label: "Send from", hint: "Only if different from the login name", optional: true, pattern: EMAIL },
      { key: "to", label: "Send new enquiries to", hint: "Empty means the help desk address", optional: true, pattern: EMAIL },
    ],
  },
  {
    id: "whatsapp", name: "WhatsApp", use: "Messages to buyers and builders", live: false,
    fields: [
      { key: "provider", label: "Company" },
      { key: "key", label: "API key", secret: true, pattern: TOKEN },
      { key: "sender", label: "Sender number or ID", optional: true },
    ],
  },
  {
    id: "sms", name: "SMS login codes", use: "Login codes for buyers", live: false,
    fields: [
      { key: "provider", label: "Company" },
      { key: "key", label: "API key", secret: true, pattern: TOKEN },
      { key: "sender", label: "Sender ID", optional: true },
      { key: "template", label: "DLT template ID", optional: true, pattern: /^\d{10,25}$/ },
    ],
  },
  {
    id: "meta", name: "Meta leads", use: "Adds leads from Facebook and Instagram forms to the CRM", live: true,
    fields: [
      { key: "page", label: "Page ID", pattern: /^\d{5,25}$/ },
      { key: "token", label: "Page access token", secret: true, pattern: TOKEN },
      { key: "secret", label: "App secret", secret: true, pattern: TOKEN },
      { key: "verify", label: "Verify token", secret: true, hint: "Any long word you make up. Type the same one in Meta", pattern: TOKEN },
    ],
  },
  {
    id: "google", name: "Google leads", use: "Adds leads from Google Ads forms to the CRM", live: true,
    fields: [{ key: "key", label: "Webhook key", secret: true, hint: "The same key you type in the Google lead form", pattern: TOKEN }],
  },
  {
    id: "claude", name: "Claude", use: "First draft of property reports", live: true,
    fields: [{ key: "key", label: "API key", secret: true, hint: "Starts with sk-ant-", pattern: /^sk-ant-\S{10,}$/ }],
  },
];

type Values = Record<string, string>;

/** The saved values, for server code only. Never return these from a page or an action. */
export async function appKeys(id: string): Promise<Values | null> {
  const [r] = await (await db()).query<{ data_enc: string }>("select data_enc from app_keys where app = $1", [id]);
  return r ? (JSON.parse(await decrypt(r.data_enc)) as Values) : null;
}

/** Short secrets show no characters at all: four of eight would give half away. */
const mask = (v: string) => (v.length >= 16 ? `•••• ${v.slice(-4)}` : "••••••••");

export interface AppView {
  id: string;
  name: string;
  use: string;
  live: boolean;
  fields: { key: string; label: string; secret: boolean; optional: boolean; hint?: string }[];
  saved: null | { by: string; at: Date; /** secrets are masked */ shown: Values };
}

export async function listApps(): Promise<AppView[]> {
  const rows = await (await db()).query<{ app: string; shown: Values; by: string; at: Date }>("select k.app, k.shown, s.name as by, k.updated_at as at from app_keys k join staff s on s.id = k.updated_by");
  return APPS.map((a) => {
    const r = rows.find((x) => x.app === a.id);
    return {
      id: a.id, name: a.name, use: a.use, live: a.live,
      fields: a.fields.map((f) => ({ key: f.key, label: f.label, secret: !!f.secret, optional: !!f.optional, hint: f.hint })),
      saved: r ? { by: r.by, at: r.at, shown: r.shown } : null,
    };
  });
}

/** An empty secret keeps the saved one. `test` runs before anything is saved and returns an error message, or null. */
export async function saveApp(me: Staff, id: string, given: Values, test?: (v: Values) => Promise<string | null>): Promise<string | null> {
  const app = APPS.find((a) => a.id === id);
  if (!app) return "Unknown app.";
  let old: Values = {};
  try {
    old = (await appKeys(id)) ?? {};
  } catch {
    // Saved with another encryption key, so it cannot be read. Every field has to be entered again.
  }
  const next: Values = {};
  for (const f of app.fields) {
    const v = (given[f.key] ?? "").trim() || (f.secret ? old[f.key] ?? "" : "");
    if (!v && !f.optional) return `Enter: ${f.label}.`;
    if (v.length > 2000 || /[\u0000-\u001f]/.test(v) || (v && f.pattern && !f.pattern.test(v))) return `${f.label} does not look right. Please check it.`;
    if (v) next[f.key] = v;
  }
  if (id === "email") {
    // Otherwise a saved password could be sent to any server someone types in.
    if (old.pass && !given.pass?.trim() && (next.host !== old.host || next.port !== old.port)) return "Enter the password again when you change the mail server.";
    if (!next.from && !EMAIL.test(next.user)) return "This login name is not an email address, so fill in Send from.";
  }
  const changed = app.fields.filter((f) => next[f.key] !== old[f.key]).map((f) => f.label);
  if (!changed.length) return "Nothing was changed.";
  const failed = await test?.(next);
  if (failed) return failed;

  const enc = await encrypt(JSON.stringify(next));
  const shown = Object.fromEntries(app.fields.filter((f) => next[f.key]).map((f) => [f.key, f.secret ? mask(next[f.key]) : next[f.key]]));
  await (await db()).tx(async (q) => {
    await q.query(
      `insert into app_keys (app, data_enc, shown, updated_by) values ($1,$2,$3::jsonb,$4)
       on conflict (app) do update set data_enc = excluded.data_enc, shown = excluded.shown, updated_by = excluded.updated_by, updated_at = now()`,
      [id, enc, JSON.stringify(shown), me.id]);
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'key saved',$2,$3::jsonb)", [me.id, id, JSON.stringify({ changed })]);
  });
  return null;
}

export async function removeApp(me: Staff, id: string): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [r] = await q.query("delete from app_keys where app = $1 returning app", [id]);
    if (!r) return "This key was already removed.";
    await q.query("insert into activity_log (staff_id, action, record) values ($1,'key removed',$2)", [me.id, id]);
    return null;
  });
}

export async function keyHistory() {
  const rows = await (await db()).query<{ id: number; name: string; email: string; at: Date; action: string; record: string; data: { changed?: string[] } }>(
    "select a.id::int as id, s.name, s.email, a.at, a.action, a.record, a.data from activity_log a join staff s on s.id = a.staff_id where a.action in ('key saved','key removed') order by a.at desc, a.id desc limit 50"
  );
  return rows.map((r) => ({ ...r, app: APPS.find((a) => a.id === r.record)?.name ?? r.record }));
}
