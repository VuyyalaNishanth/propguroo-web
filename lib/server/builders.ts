/** Builder companies, their people and their login. Everything a builder reads is limited to builder.company_id. */

import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PROJECTS } from "@/lib/data";
import { MAX_AGREEMENT_MB } from "@/lib/booking";
import { makeCode, useCode } from "./codes";
import { welcome } from "./coins";
import { DATA_DIR, db } from "./pg";
import { fileType } from "./registrations";
import type { Staff } from "./staff";

export interface Builder {
  id: string;
  name: string;
  email: string;
  role: "owner" | "member";
  company_id: string;
  company: string;
}

/* ---------- Login ---------- */

const COOKIE = "pg_builder";
const HOURS = 12;
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const ACTIVE = "u.active and c.active";

export async function issueBuilderCode(email: string): Promise<string | null> {
  const [u] = await (await db()).query(`select 1 from builder_users u join builder_companies c on c.id = u.company_id where u.email = $1 and ${ACTIVE}`, [email]);
  return u ? makeCode(`builder:${email}`) : null;
}

export async function builderSignIn(email: string, code: string): Promise<boolean> {
  if (!(await useCode(`builder:${email}`, code))) return false;
  const d = await db();
  const token = crypto.randomBytes(32).toString("base64url");
  const [s] = await d.query<{ user_id: string }>(
    `insert into builder_sessions (token_hash, user_id, expires_at)
     select $1, u.id, now() + make_interval(hours => $3::int) from builder_users u join builder_companies c on c.id = u.company_id where u.email = $2 and ${ACTIVE} returning user_id`,
    [sha(token), email, HOURS]
  );
  if (!s) return false;
  await d.query("insert into activity_log (builder_user_id, action) values ($1, 'login')", [s.user_id]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/builder", maxAge: HOURS * 3600 });
  return true;
}

export async function builderSignOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await db()).query("delete from builder_sessions where token_hash = $1", [sha(token)]);
  jar.delete({ name: COOKIE, path: "/builder" });
}

export const currentBuilder = cache(async (): Promise<Builder | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [b] = await (await db()).query<Builder>(
    `select u.id, u.name, u.email, u.role, u.company_id, c.name as company
     from builder_sessions x join builder_users u on u.id = x.user_id join builder_companies c on c.id = u.company_id
     where x.token_hash = $1 and x.expires_at > now() and ${ACTIVE}`,
    [sha(token)]
  );
  return b ?? null;
});

/** Call this first in every builder page and action. */
export async function requireBuilder(role?: "owner"): Promise<Builder> {
  const b = await currentBuilder();
  if (!b) redirect("/builder/login");
  if (role === "owner" && b.role !== "owner") redirect("/builder");
  return b;
}

/* ---------- Companies, managed by admin ---------- */

export interface Company {
  id: string;
  name: string;
  active: boolean;
  agreement_date: string;
  dispute_hours: number;
  credit_days: number;
  silence_accepts: boolean;
  /** % of the price */
  commission_pct: number | null;
  has_file: boolean;
  projects: string[];
  waiting: number;
  users: { id: string; name: string; email: string; role: "owner" | "member" }[];
}

export async function listCompanies(): Promise<Company[]> {
  return (await db()).query<Company>(
    `select c.id, c.name, c.active, to_char(c.agreement_date, 'YYYY-MM-DD') as agreement_date, c.dispute_hours, c.credit_days, c.silence_accepts, c.commission_pct::float8 as commission_pct, c.agreement_file is not null as has_file,
       coalesce((select jsonb_agg(p.project order by p.project) from property_builders p where p.company_id = c.id), '[]') as projects,
       (select count(*) from registrations r where r.company_id = c.id and r.status = 'waiting')::int as waiting,
       coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name, 'email', u.email, 'role', u.role) order by u.role desc, u.name) from builder_users u where u.company_id = c.id and u.active), '[]') as users
     from builder_companies c order by c.active desc, c.name`
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f-]{36}$/;
const unique = (e: unknown) => (e as { code?: string }).code === "23505";

export interface CompanyInput {
  /** empty for a new company */
  id: string;
  name: string;
  agreement: string;
  hours: number;
  days: number;
  silence: boolean;
  /** % of the price, or null when the agreement says something else */
  commission: number | null;
  projects: string[];
  ownerName: string;
  ownerEmail: string;
}

export async function saveCompany(me: Staff, c: CompanyInput): Promise<string | null> {
  if (c.name.length < 2) return "Enter the company name.";
  if (!/^20\d\d-\d\d-\d\d$/.test(c.agreement) || Number.isNaN(Date.parse(c.agreement))) return "Enter the date of the signed agreement.";
  if (!Number.isInteger(c.hours) || c.hours < 1 || c.hours > 720) return "The time to answer must be 1 to 720 hours.";
  if (!Number.isInteger(c.days) || c.days < 1 || c.days > 730) return "The credit must be 1 to 730 days.";
  if (c.commission != null && !(c.commission > 0 && c.commission <= 25)) return "The commission must be between 0 and 25%, or empty.";
  if (c.id && !UUID.test(c.id)) return "Unknown company.";
  if (!c.id && (c.ownerName.length < 2 || !EMAIL.test(c.ownerEmail))) return "Enter the owner's name and a valid email.";
  const projects = [...new Set(c.projects)].filter((s) => PROJECTS.some((p) => p.slug === s));
  try {
    return await (await db()).tx(async (q) => {
      const terms = [c.name, c.agreement, c.hours, c.days, c.silence, c.commission ?? null];
      const [row] = c.id
        ? await q.query<{ id: string }>("update builder_companies set name = $1, agreement_date = $2::date, dispute_hours = $3, credit_days = $4, silence_accepts = $5, commission_pct = $6 where id = $7 and active returning id", [...terms, c.id])
        : await q.query<{ id: string }>("insert into builder_companies (name, agreement_date, dispute_hours, credit_days, silence_accepts, commission_pct) values ($1,$2::date,$3,$4,$5,$6) returning id", terms);
      if (!row) return "This company is closed.";
      if (!c.id) await q.query("insert into builder_users (company_id, name, email, role) values ($1,$2,$3,'owner')", [row.id, c.ownerName, c.ownerEmail]);
      if (!c.id) await welcome(q, row.id);
      // Only what the form showed. Drafts and properties that were taken down stay with their builder.
      await q.query("delete from property_builders where company_id = $1 and project in (select jsonb_array_elements_text($2::jsonb))", [row.id, JSON.stringify(PROJECTS.map((p) => p.slug))]);
      for (const p of projects) {
        const [ok] = await q.query("insert into property_builders (project, company_id) values ($1,$2) on conflict do nothing returning project", [p, row.id]);
        if (!ok) throw new Taken(p);
      }
      await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'builder saved',$2,$3::jsonb)", [me.id, row.id, JSON.stringify({ name: c.name, agreement: c.agreement, hours: c.hours, days: c.days, silence: c.silence, commission: c.commission, projects })]);
      return null;
    });
  } catch (e) {
    if (e instanceof Taken) return `${PROJECTS.find((p) => p.slug === e.message)?.name} already belongs to another builder.`;
    if (unique(e)) return "This company name or email is already in use.";
    throw e;
  }
}
class Taken extends Error {}

/* The signed agreement. An older file stays on disk, because its terms may still count for older bookings. */

const AGREEMENTS = path.join(DATA_DIR, "agreements");
export async function saveAgreement(me: Staff, id: string, file: Buffer): Promise<string | null> {
  if (!UUID.test(id)) return "Unknown company.";
  const type = fileType(file);
  if (!type) return "The agreement must be a PDF, JPG or PNG file.";
  if (file.length > MAX_AGREEMENT_MB * 1024 * 1024) return `The agreement is larger than ${MAX_AGREEMENT_MB} MB.`;
  const name = `${crypto.randomUUID()}.${type}`;
  const full = path.join(AGREEMENTS, name);
  await fs.mkdir(AGREEMENTS, { recursive: true });
  await fs.writeFile(full, file, { flag: "wx", mode: 0o600 });
  let saved = false;
  try {
    return await (await db()).tx(async (q) => {
      const [old] = await q.query<{ agreement_file: string | null }>("select agreement_file from builder_companies where id = $1 and active for update", [id]);
      if (!old) return "This company is closed.";
      await q.query("update builder_companies set agreement_file = $2 where id = $1", [id, name]);
      await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'agreement uploaded',$2,$3::jsonb)", [me.id, id, JSON.stringify({ file: name, before: old.agreement_file })]);
      saved = true;
      return null;
    });
  } catch (e) {
    saved = false;
    throw e;
  } finally {
    if (!saved) await fs.unlink(full).catch(() => undefined);
  }
}
/** `by` is logged. A builder passes their own company id, never one from the address. */
export async function readAgreement(by: { staff?: string; builder?: string }, id: string) {
  if (!UUID.test(id)) return null;
  const d = await db();
  const [c] = await d.query<{ agreement_file: string | null }>("select agreement_file from builder_companies where id = $1", [id]);
  if (!c?.agreement_file) return null;
  const bytes = await fs.readFile(path.join(AGREEMENTS, path.basename(c.agreement_file)));
  await d.query("insert into activity_log (staff_id, builder_user_id, action, record) values ($1,$2,'agreement viewed',$3)", [by.staff ?? null, by.builder ?? null, id]);
  return { name: `agreement${path.extname(c.agreement_file)}`, bytes };
}
/** Own terms, for the builder's screens. */
export async function termsOf(b: Builder) {
  const [c] = await (await db()).query<{ pct: number | null; has_file: boolean }>("select commission_pct::float8 as pct, agreement_file is not null as has_file from builder_companies where id = $1", [b.company_id]);
  return c;
}

/** Ends every login of the company. Its enquiries and credit records stay. */
export async function closeCompany(me: Staff, id: string): Promise<string | null> {
  if (!UUID.test(id)) return "Unknown company.";
  return (await db()).tx(async (q) => {
    const [c] = await q.query("update builder_companies set active = false where id = $1 and active returning id", [id]);
    if (!c) return "This company is already closed.";
    await q.query("delete from property_builders where company_id = $1", [id]);
    await q.query("delete from builder_sessions where user_id in (select id from builder_users where company_id = $1)", [id]);
    await q.query("insert into activity_log (staff_id, action, record) values ($1,'builder closed',$2)", [me.id, id]);
    return null;
  });
}

/* ---------- The company's own team, managed by its owner ---------- */

export async function listTeam(b: Builder) {
  return (await db()).query<{ id: string; name: string; email: string; role: "owner" | "member" }>("select id, name, email, role from builder_users where company_id = $1 and active order by role desc, name", [b.company_id]);
}

export async function addMember(b: Builder, m: { name: string; email: string; role: string }): Promise<string | null> {
  if (b.role !== "owner") return "Only the owner can do this.";
  if (m.name.length < 2) return "Enter a name.";
  if (!EMAIL.test(m.email)) return "Enter a valid email.";
  if (m.role !== "owner" && m.role !== "member") return "Choose a role.";
  if (m.email === b.email) return "You cannot change your own account here.";
  return (await db()).tx(async (q) => {
    // Someone removed earlier can be added again, but only inside the same company.
    const [u] = await q.query<{ id: string }>(
      `insert into builder_users (company_id, name, email, role) values ($1,$2,$3,$4)
       on conflict (email) do update set name = excluded.name, role = excluded.role, active = true where builder_users.company_id = excluded.company_id returning id`,
      [b.company_id, m.name, m.email, m.role]
    );
    if (!u) return "This email cannot be added. Please use another one.";
    await q.query("insert into activity_log (builder_user_id, action, record, data) values ($1,'builder member saved',$2,$3::jsonb)", [b.id, u.id, JSON.stringify({ role: m.role })]);
    return null;
  });
}

export async function removeMember(b: Builder, id: string): Promise<string | null> {
  if (b.role !== "owner") return "Only the owner can do this.";
  if (!UUID.test(id)) return "Unknown account.";
  if (id === b.id) return "You cannot remove yourself.";
  return (await db()).tx(async (q) => {
    const [u] = await q.query("update builder_users set active = false where id = $1 and company_id = $2 and active returning id", [id, b.company_id]);
    if (!u) return "This person was already removed.";
    await q.query("delete from builder_sessions where user_id = $1", [id]);
    await q.query("insert into activity_log (builder_user_id, action, record) values ($1,'builder member removed',$2)", [b.id, id]);
    return null;
  });
}
