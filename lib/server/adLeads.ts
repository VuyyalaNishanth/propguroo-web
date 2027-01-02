/**
 * Leads from Meta and Google Ads lead forms.
 *
 * Every lead is written to the ad_leads inbox before the ad company gets its "received" answer, then moved
 * into the CRM. Meta sends only a lead number, so the answers are fetched with the page access token. When
 * that fails (expired token, network) the lead stays in the inbox and is tried again.
 */

import crypto from "node:crypto";
import { PROJECTS } from "@/lib/data";
import { appKeys } from "./apps";
import { cleanPhone, insertLead, toLead, type Lead, type LeadInput } from "./crm";
import { mailLead, sendMail } from "./leadMail";
import { db, decrypt, encrypt } from "./pg";

export type Provider = "meta" | "google";
const SOURCE: Record<Provider, string> = { meta: "Meta ads", google: "Google ads" };
const GRAPH = "https://graph.facebook.com/v26.0";
/** Meta stops giving out a lead after 90 days. */
const GIVE_UP_DAYS = 85;
/** Minutes to the next try, by tries so far. */
const WAIT = [1, 5, 15, 60, 360];

/** What is kept in the inbox: the answers, or for a new Meta lead only its number (in ad_leads.ext_id). */
interface Kept {
  answers?: [string, string][];
  /** utm_campaign and utm_content in the marketing report */
  campaign?: string;
  ad?: string;
  form?: string;
  property?: string;
  /** optional tick boxes the buyer left empty */
  unticked?: string[];
}

export const sameText = (a: string, b: string) => {
  const h = (s: string) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};
const text = (v: unknown, max = 300) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, max) : "");
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/* ---------- Inbox ---------- */

/** True when this lead was not seen before. Both companies may send the same lead more than once. */
async function keep(provider: Provider, id: string, data: Kept, test = false) {
  const [row] = await (await db()).query(
    `insert into ad_leads (provider, ext_id, state, data_enc, done_at) values ($1,$2,$3,$4,case when $3 = 'test' then now() end)
     on conflict (provider, ext_id) do update set received_at = now(), done_at = now() where ad_leads.state = 'test' and excluded.state = 'test' returning ext_id`,
    [provider, id, test ? "test" : "waiting", test ? null : await encrypt(JSON.stringify(data))]
  );
  return !!row && !test;
}

/* ---------- Google: the whole lead arrives in the request ---------- */

/** Returns the lead number when it still has to be added to the CRM. */
export async function receiveGoogle(b: Record<string, unknown>, q: URLSearchParams): Promise<string | null> {
  const id = text(b.lead_id, 500);
  const answers = (Array.isArray(b.user_column_data) ? b.user_column_data : []).slice(0, 60).flatMap((c: Record<string, unknown> | null): [string, string][] => {
    const key = text(c?.column_id, 120) || text(c?.column_name, 120);
    const value = text(c?.string_value, 500);
    return key && value ? [[key, value]] : [];
  });
  const fresh = await keep("google", id, {
    answers,
    campaign: text(q.get("campaign"), 100) || text(b.campaign_id, 40) || undefined,
    ad: text(b.creative_id, 40) || undefined,
    form: text(b.form_id, 40) || undefined,
    property: text(q.get("property"), 100) || undefined,
  }, b.is_test === true);
  return fresh ? id : null;
}

/* ---------- Meta: the request holds only lead numbers ---------- */

export function metaSigned(raw: Buffer, header: string | null, secret: string) {
  return !!header && sameText(header, `sha256=${crypto.createHmac("sha256", secret).update(raw).digest("hex")}`);
}

/** Returns the lead numbers that still have to be added to the CRM. */
export async function receiveMeta(b: Record<string, unknown>, page: string): Promise<string[]> {
  const out: string[] = [];
  if (b.object !== "page" || !Array.isArray(b.entry)) return out;
  for (const e of b.entry as ({ changes?: unknown } | null)[])
    for (const c of (Array.isArray(e?.changes) ? e.changes : []) as ({ field?: unknown; value?: Record<string, unknown> } | null)[]) {
      const id = text(c?.value?.leadgen_id, 40);
      if (c?.field !== "leadgen" || !/^\d+$/.test(id)) continue;
      // The Test button in Meta's webhook screen sends made-up numbers for a page that is not ours.
      if (await keep("meta", id, {}, text(c.value?.page_id, 40) !== page)) out.push(id);
    }
  return out;
}

class GraphError extends Error {
  constructor(message: string, readonly code?: number) {
    super(message);
  }
}
/** The proof shows Meta that the caller also has the app secret. */
async function graph(path: string, params: Record<string, string>, k: { token: string; secret: string }, method = "GET") {
  const q = new URLSearchParams({ ...params, appsecret_proof: crypto.createHmac("sha256", k.secret).update(k.token).digest("hex") });
  const res = await fetch(`${GRAPH}/${path}?${q}`, { method, headers: { Authorization: `Bearer ${k.token}` }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const j = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const err = j?.error as { message?: string; code?: number } | undefined;
  if (!res.ok || err || !j) throw new GraphError(text(err?.message, 200) || `Meta answered ${res.status}`, err?.code);
  return j;
}

/** Checks new Meta keys and asks Meta to send this page's leads to us. Returns an error message, or null. */
export async function connectMeta(v: Record<string, string>): Promise<string | null> {
  try {
    await graph(`${v.page}/subscribed_apps`, { subscribed_fields: "leadgen" }, { token: v.token, secret: v.secret }, "POST");
    return null;
  } catch (e) {
    return e instanceof GraphError ? `Meta did not accept these details: “${e.message}” Nothing was saved.` : "Could not reach Meta. Nothing was saved. Please try again.";
  }
}

const BASIC = "created_time,id,form_id,field_data";
async function fetchMeta(id: string): Promise<Kept> {
  const k = await appKeys("meta");
  if (!k) throw new Error("The Meta keys were removed");
  const keys = { token: k.token, secret: k.secret };
  const j = await graph(id, { fields: `${BASIC},campaign_name,adset_name,ad_name,custom_disclaimer_responses` }, keys).catch((e) => {
    // Without the ads permission Meta refuses the campaign names. The buyer's answers matter more.
    if (e instanceof GraphError && e.code !== 190) return graph(id, { fields: BASIC }, keys);
    throw e;
  });
  const list = <T,>(v: unknown) => (Array.isArray(v) ? v : []) as T[];
  const answers = list<{ name?: unknown; values?: unknown }>(j.field_data).slice(0, 60).flatMap((f): [string, string][] => {
    const key = text(f?.name, 120);
    const value = list<unknown>(f?.values).map((x) => text(x, 500)).filter(Boolean).join(", ");
    return key && value ? [[key, value]] : [];
  });
  return {
    answers,
    campaign: text(j.campaign_name, 100) || undefined,
    ad: [text(j.adset_name, 100), text(j.ad_name, 100)].filter(Boolean).join(" / ") || undefined,
    form: text(j.form_id, 40) || undefined,
    unticked: list<{ checkbox_key?: unknown; is_checked?: unknown }>(j.custom_disclaimer_responses).filter((d) => d?.is_checked !== true && d?.is_checked !== "1" && d?.is_checked !== "true").map((d) => text(d?.checkbox_key, 80)).filter(Boolean),
  };
}

/* ---------- From a form to a CRM lead ---------- */

const NAME = new Set(["fullname", "firstname", "lastname"]);
const isPhone = (k: string) => /phone|mobile|whatsapp/.test(k);

/** The property written on the form or web address, else the one whose name is in the campaign, ad or answers. */
function findProject(k: Kept) {
  const given = norm(k.property ?? k.answers?.find(([n]) => norm(n) === "property")?.[1] ?? "");
  const exact = given && PROJECTS.find((p) => norm(p.slug) === given || norm(p.name) === given);
  if (exact) return exact.slug;
  const words = [k.campaign, k.ad, ...(k.answers ?? []).map(([, v]) => v)].map((s) => norm(s ?? ""));
  return PROJECTS.filter((p) => norm(p.name).length > 5 && words.some((w) => w.includes(norm(p.name)))).sort((a, b) => b.name.length - a.name.length)[0]?.slug;
}

const describe = (k: Kept) => (k.answers ?? []).map(([n, v]) => `${n.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}: ${v}`);

/** Null when there is no Indian mobile number: every CRM lead needs one. */
function toInput(provider: Provider, k: Kept): LeadInput | null {
  const answers = (k.answers ?? []).map(([n, v]) => [norm(n), v] as const);
  const phone = answers.filter(([n]) => isPhone(n)).map(([, v]) => cleanPhone(v)).find(Boolean);
  if (!phone) return null;
  const get = (n: string) => answers.find(([x]) => x === n)?.[1];
  const name = (get("fullname") ?? [get("firstname"), get("lastname")].filter(Boolean).join(" ")).replace(/\s+/g, " ").slice(0, 80);
  const rest = { ...k, answers: k.answers!.filter(([n, v]) => !NAME.has(norm(n)) && !(isPhone(norm(n)) && cleanPhone(v) === phone)) };
  return {
    kind: "ad-form",
    name: name.length < 2 ? "Name not given" : name,
    phone,
    project: findProject(k),
    message: describe(rest).join(". ").slice(0, 1000) || undefined,
    attribution: { utm: { utm_source: provider, utm_medium: "lead-form", ...(k.campaign && { utm_campaign: k.campaign }), ...(k.ad && { utm_content: k.ad }) } },
  };
}

const isMetaTest = (k: Kept) => !!k.answers?.some(([, v]) => /<test lead: dummy data/i.test(v));

/** Moves one lead from the inbox into the CRM. Safe to run twice: the inbox row is locked and used once. */
export async function processAdLead(provider: Provider, id: string) {
  const d = await db();
  const [row] = await d.query<{ data_enc: string }>("select data_enc from ad_leads where provider = $1 and ext_id = $2 and state = 'waiting'", [provider, id]);
  if (!row) return;
  let lead: Lead | null = null;
  try {
    let k = JSON.parse(await decrypt(row.data_enc)) as Kept;
    if (provider === "meta" && !k.answers) k = await fetchMeta(id);
    const test = provider === "meta" && isMetaTest(k);
    const input = test ? null : toInput(provider, k);
    // No CRM lead without a number, so the help desk gets the answers. If that email fails, this is tried again.
    if (!test && !input)
      await sendMail({ subject: `${SOURCE[provider]} lead without an Indian mobile number`, text: `This lead is not in the CRM, because it has no Indian mobile number. Please reply to the buyer directly.\n\n${describe(k).join("\n")}` }).catch((e) => {
        throw new Error(`No Indian mobile number, and the help desk email failed: ${(e as Error).message}`);
      });
    const consent = [`${SOURCE[provider]} lead form${k.form ? ` ${k.form}` : ""}: sent by the buyer, who saw the privacy policy linked on the form`, k.unticked?.length && `Left unticked: ${k.unticked.join(", ")}`].filter(Boolean).join(". ");
    const done = await d.tx(async (q) => {
      const [mine] = await q.query("select 1 from ad_leads where provider = $1 and ext_id = $2 and state = 'waiting' for update", [provider, id]);
      if (!mine) return null;
      const saved = input && (await insertLead(q, input, SOURCE[provider], consent));
      // The answers are in the CRM or the email now, so this copy is removed.
      await q.query("update ad_leads set state = $3, data_enc = null, lead_no = $4, problem = $5, done_at = now() where provider = $1 and ext_id = $2", [
        provider, id, test ? "test" : saved ? "saved" : "problem", saved?.no ?? null, test || saved ? null : "No Indian mobile number",
      ]);
      return { saved };
    });
    if (done?.saved && input) lead = toLead(input, done.saved);
  } catch (e) {
    await postpone(provider, id, (e as Error).message);
    return;
  }
  // Never log the buyer's name or phone number.
  if (lead) {
    console.info("[ad lead] saved", { id: lead.id, provider, repeat: lead.repeat });
    await mailLead(lead);
  }
}

async function postpone(provider: Provider, id: string, reason: string) {
  console.error("[ad lead] could not be added yet", provider, reason);
  const [r] = await (await db()).query<{ tries: number; state: string }>(
    `update ad_leads set tries = tries + 1, problem = $3, next_try = now() + make_interval(mins => ($4::jsonb->>least(tries, ${WAIT.length - 1}))::int),
       state = case when received_at < now() - interval '${GIVE_UP_DAYS} days' then 'problem' else 'waiting' end
     where provider = $1 and ext_id = $2 and state = 'waiting' returning tries, state`,
    [provider, id, text(reason, 200), JSON.stringify(WAIT)]
  );
  if (r?.tries === 3) await alertOnce(provider, reason);
}

// One email in 12 hours, however many leads wait for the same reason.
const g = globalThis as unknown as { __adAlert?: number; __adTimer?: NodeJS.Timeout };
async function alertOnce(provider: Provider, reason: string) {
  if ((g.__adAlert ?? 0) > Date.now() - 12 * 3600_000) return;
  g.__adAlert = Date.now();
  await sendMail({ subject: `${SOURCE[provider]} leads are waiting`, text: `New leads arrive but cannot be added to the CRM yet.\n\nReason: ${reason}\n\nNothing is lost: we keep trying. If the reason is about an access token, add a new one in the staff panel under API keys.` }).catch((e) => console.error("[ad lead] email failed", (e as Error).message));
}

/** Leads whose next try is due, oldest first. */
export async function retryAdLeads() {
  const due = await (await db()).query<{ provider: Provider; ext_id: string }>("select provider, ext_id from ad_leads where state = 'waiting' and next_try <= now() order by received_at limit 50");
  for (const r of due) await processAdLead(r.provider, r.ext_id);
}
/** After new keys are saved, everything that waits is tried in the next minute. */
export async function retrySoon(provider: string) {
  await (await db()).query("update ad_leads set next_try = now() where provider = $1 and state = 'waiting'", [provider]);
}

/** Called once when the server starts. */
export function startAdLeads() {
  clearInterval(g.__adTimer);
  let busy = false;
  g.__adTimer = setInterval(async () => {
    if (busy) return;
    busy = true;
    await retryAdLeads().catch((e) => console.error("[ad lead] retry failed", (e as Error).message));
    busy = false;
  }, 60_000);
  g.__adTimer.unref();
}

/* ---------- API keys page (admin only: callers check the role) ---------- */

export interface AdStatus {
  saved: number;
  waiting: number;
  problems: number;
  last: Date | null;
  lastTest: Date | null;
  reason: string | null;
}
export async function adStatus(): Promise<Record<string, AdStatus>> {
  const rows = await (await db()).query<AdStatus & { provider: Provider }>(
    `select provider, count(*) filter (where state = 'saved')::int as saved, count(*) filter (where state = 'waiting')::int as waiting,
       count(*) filter (where state = 'problem')::int as problems, max(received_at) filter (where state <> 'test') as last, max(received_at) filter (where state = 'test') as "lastTest",
       (array_agg(problem order by received_at desc) filter (where state = 'waiting' and problem is not null))[1] as reason
     from ad_leads group by 1`);
  return Object.fromEntries(rows.map((r) => [r.provider, r]));
}
