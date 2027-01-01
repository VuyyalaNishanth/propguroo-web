/**
 * Registering a buyer with a builder: share → Accept (the number opens) or dispute → admin decides.
 *
 * Rule that must never break: nothing a builder can load contains the buyer's number before it is opened.
 * So the builder queries below do not even read the encrypted number until then, and the buyer's message and the
 * free text of the enquiry are never passed on, because buyers type numbers into them.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getProject } from "@/lib/data";
import { leadCode, type Stage } from "@/lib/crm";
import type { Builder } from "./builders";
import { sendMail, mailReady } from "./leadMail";
import { DATA_DIR, db, decrypt, type Queryable } from "./pg";
import type { Staff } from "./staff";
import { fmt, isoDay, istDay } from "./time";

export type Status = "waiting" | "accepted" | "disputed" | "closed";

/** The active company behind a property, or null. */
export async function builderOf(q: Queryable, project: string) {
  const [c] = await q.query<{ id: string; name: string }>("select c.id, c.name from property_builders p join builder_companies c on c.id = p.company_id where p.project = $1 and c.active", [project]);
  return c ?? null;
}

/** Call inside a transaction, and only when the buyer agreed to this builder. True when it is a new registration. */
export async function register(q: Queryable, no: number, company: { id: string; name: string }, consent: string, by?: Staff): Promise<boolean> {
  const [r] = await q.query(
    `insert into registrations (lead_no, company_id, consent, due_at) select $1, id, $3, now() + make_interval(hours => dispute_hours) from builder_companies where id = $2
     on conflict (lead_no) do nothing returning lead_no`,
    [no, company.id, consent]
  );
  if (r) await event(q, no, { what: `Shared with ${company.name}`, note: consent }, by?.id);
  return !!r;
}
const event = (q: Queryable, no: number, data: Record<string, string | undefined>, staff?: string) =>
  q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,'builder',$3::jsonb)", [no, staff ?? null, JSON.stringify(data)]);
const logBuilder = (q: Queryable, b: Builder, action: string, no: number) =>
  q.query("insert into activity_log (builder_user_id, action, record) values ($1,$2,$3)", [b.id, action, leadCode(no)]);

/** Where the agreement says so, silence counts as accepted. The number still opens only when someone taps for it. */
async function settle(q: Queryable) {
  const done = await q.query<{ lead_no: number }>(
    `update registrations r set status = 'accepted', by_silence = true, decided_at = r.due_at, credit_until = r.due_at + make_interval(days => c.credit_days)
     from builder_companies c where c.id = r.company_id and r.status = 'waiting' and r.due_at <= now() and c.silence_accepts returning r.lead_no::int as lead_no`
  );
  for (const d of done) await event(q, d.lead_no, { what: "Counted as accepted: the builder did not answer in time" });
}

/* ---------- Staff side ---------- */

export interface Registration {
  company: string;
  status: Status;
  by_silence: boolean;
  sent_at: Date;
  due_at: Date;
  decided_at: Date | null;
  credit_until: Date | null;
  opened_at: Date | null;
  ruling: string | null;
}
/** Callers check first that this lead belongs to the staff member. */
export async function registrationOf(no: number): Promise<Registration | null> {
  const d = await db();
  await d.tx(settle);
  const [r] = await d.query<Registration>(
    "select c.name as company, r.status, r.by_silence, r.sent_at, r.due_at, r.decided_at, r.credit_until, r.opened_at, r.ruling from registrations r join builder_companies c on c.id = r.company_id where r.lead_no = $1", [no]);
  return r ?? null;
}
export async function companyOf(project: string | null) {
  return project ? builderOf(await db(), project) : null;
}

export async function shareLead(me: Staff, no: number, agreed: boolean): Promise<{ error: string } | { company: string }> {
  if (!agreed) return { error: "Confirm that the buyer agreed." };
  return (await db()).tx(async (q) => {
    const [l] = await q.query<{ project: string | null }>("select project from leads where no = $1 and stage not in ('Booked','Lost') and ($2 = 'admin' or staff_id = $3) for update", [no, me.role, me.id]);
    if (!l) return { error: "This lead is closed or not yours." };
    const c = l.project ? await builderOf(q, l.project) : null;
    if (!c) return { error: "This property has no builder login yet." };
    const ok = await register(q, no, c, `The buyer agreed on a call to share their details with ${c.name}`, me);
    return ok ? { company: c.id } : { error: "This lead was already shared." };
  });
}

export interface Dispute {
  no: number;
  buyer: string;
  project: string | null;
  company: string;
  enquired_at: Date;
  disputed_at: Date;
  disputed_by: string;
  proof_date: string;
  proof_note: string;
  bdm: string | null;
}
export async function listDisputes() {
  return (await db()).query<Dispute>(
    `select l.no::int as no, l.name as buyer, l.project, c.name as company, l.created_at as enquired_at, r.disputed_at, u.name as disputed_by, to_char(r.proof_date, 'YYYY-MM-DD') as proof_date, r.proof_note, s.name as bdm
     from registrations r join leads l on l.no = r.lead_no join builder_companies c on c.id = r.company_id join builder_users u on u.id = r.disputed_by left join staff s on s.id = l.staff_id
     where r.status = 'disputed' order by r.disputed_at`
  );
}
export async function countDisputes() {
  const [r] = await (await db()).query<{ n: number }>("select count(*)::int as n from registrations where status = 'disputed'");
  return r.n;
}

export async function ruleDispute(me: Staff, no: number, winner: string, reason: string): Promise<{ error: string } | { company: string }> {
  if (winner !== "propguroo" && winner !== "builder") return { error: "Choose whose record is earlier." };
  if (reason.length < 5) return { error: "Write the reason. The builder will see it." };
  return (await db()).tx(async (q) => {
    const ours = winner === "propguroo";
    const [r] = await q.query<{ company_id: string }>(
      `update registrations r set status = $2, ruling = $3, ruled_by = $4, decided_at = now(),
         opened_at = case when $2 = 'accepted' then now() end, credit_until = case when $2 = 'accepted' then now() + make_interval(days => c.credit_days) end
       from builder_companies c where c.id = r.company_id and r.lead_no = $1 and r.status = 'disputed' returning r.company_id`,
      [no, ours ? "accepted" : "closed", reason, me.id]
    );
    if (!r) return { error: "This dispute was already decided." };
    await event(q, no, { what: ours ? "Dispute decided for PropGuroo" : "Dispute decided for the builder: this was already their buyer. Offer homes from other builders", note: reason }, me.id);
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'dispute decided',$2,$3::jsonb)", [me.id, leadCode(no), JSON.stringify({ winner, reason })]);
    return { company: r.company_id };
  });
}

/** Keeps the builder's credit alive after a visit, as the agreement says. Call inside the transaction that saves the visit. */
export const renewCredit = (q: Queryable, no: number) =>
  q.query("update registrations r set credit_until = greatest(r.credit_until, now() + make_interval(days => c.credit_days)) from builder_companies c where c.id = r.company_id and r.lead_no = $1 and r.status = 'accepted'", [no]);

/* ---------- Builder side: every query has the company id in it ---------- */

/** Before the number is open: first name and one letter, with any digits taken out. */
function shortName(name: string) {
  const [first = "", ...rest] = name.replace(/[^\p{L}\p{M}\s.'-]/gu, " ").trim().split(/\s+/);
  const last = rest.at(-1);
  return [first || "Buyer", last && `${[...last][0]}.`].filter(Boolean).join(" ");
}

interface Row {
  no: number;
  name: string;
  project: string;
  unit: string | null;
  source: string;
  stage: Stage;
  status: Status;
  by_silence: boolean;
  sent_at: Date;
  due_at: Date;
  opened_at: Date | null;
  credit_until: Date | null;
  ruling: string | null;
  visit_at: Date | null;
  visit_ok_at: Date | null;
  deal_lakh: number | null;
  booked_at: Date | null;
  bdm: string | null;
}
const COLS = `l.no::int as no, l.name, l.project, l.unit, l.source, l.stage, r.status, r.by_silence, r.sent_at, r.due_at, r.opened_at, r.credit_until, r.ruling, l.visit_at, r.visit_ok_at, l.deal_lakh::float8 as deal_lakh, l.booked_at, s.name as bdm`;
const FROM = "from registrations r join leads l on l.no = r.lead_no left join staff s on s.id = l.staff_id";

export interface Enquiry extends Omit<Row, "project" | "unit" | "stage"> {
  property: string;
  unit: string | null;
  price: number | null;
  /** "Closed" stands for Lost: the reason is PropGuroo's own note */
  stage: string;
}
function view(r: Row): Enquiry {
  const p = getProject(r.project);
  const u = p?.units.find((x) => x.slug === r.unit);
  return { ...r, name: r.opened_at ? r.name : shortName(r.name), property: p?.name ?? "Property", unit: u?.label ?? null, price: u?.priceLakh ?? null, stage: r.stage === "Lost" ? "Closed" : r.stage };
}

export async function listEnquiries(b: Builder): Promise<Enquiry[]> {
  const d = await db();
  await d.tx(settle);
  return (await d.query<Row>(`select ${COLS} ${FROM} where r.company_id = $1 order by (r.status = 'waiting') desc, r.sent_at desc limit 300`, [b.company_id])).map(view);
}

export async function openEnquiry(b: Builder, no: number): Promise<{ e: Enquiry; phone: string | null } | null> {
  const d = await db();
  await d.tx(settle);
  const [r] = await d.query<Row>(`select ${COLS} ${FROM} where r.company_id = $1 and l.no = $2`, [b.company_id, no]);
  if (!r) return null;
  await d.query("update registrations set seen_at = coalesce(seen_at, now()) where lead_no = $1", [no]);
  if (!r.opened_at || r.status !== "accepted") return { e: view(r), phone: null };
  const [p] = await d.query<{ phone_enc: string }>("select l.phone_enc from leads l join registrations r on r.lead_no = l.no where l.no = $1 and r.company_id = $2 and r.status = 'accepted' and r.opened_at is not null", [no, b.company_id]);
  if (!p) return { e: view(r), phone: null };
  await logBuilder(d, b, "phone viewed", no);
  return { e: view(r), phone: await decrypt(p.phone_enc) };
}

export async function acceptEnquiry(b: Builder, no: number): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [r] = await q.query<{ by_silence: boolean }>(
      `update registrations r set status = 'accepted', opened_at = now(), decided_at = coalesce(r.decided_at, now()), decided_by = $3,
         credit_until = coalesce(r.credit_until, now() + make_interval(days => c.credit_days))
       from builder_companies c where c.id = r.company_id and r.lead_no = $1 and r.company_id = $2 and (r.status = 'waiting' or (r.status = 'accepted' and r.opened_at is null)) returning r.by_silence`,
      [no, b.company_id, b.id]
    );
    if (!r) return "This enquiry was already answered.";
    await event(q, no, { what: r.by_silence ? `${b.company} opened the number` : `${b.company} accepted`, note: `By ${b.name}` });
    await logBuilder(q, b, "enquiry accepted", no);
    return null;
  });
}

/* ---------- Disputes: the proof is a picture or PDF that only admin can open ---------- */

const PROOFS = path.join(DATA_DIR, "proofs");
export const MAX_PROOF_MB = 10;
function fileType(b: Buffer) {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  return null;
}

export async function disputeEnquiry(b: Builder, no: number, p: { date: string; note: string; file: Buffer }): Promise<string | null> {
  if (!/^20\d\d-\d\d-\d\d$/.test(p.date) || Number.isNaN(Date.parse(p.date))) return "Enter the date on your proof.";
  if (p.note.length < 5) return "Write how this buyer reached you first.";
  const type = fileType(p.file);
  if (!type) return "The proof must be a PDF, JPG or PNG file.";
  if (p.file.length > MAX_PROOF_MB * 1024 * 1024) return `The proof is larger than ${MAX_PROOF_MB} MB.`;
  const name = `${crypto.randomUUID()}.${type}`;
  await fs.mkdir(PROOFS, { recursive: true });
  await fs.writeFile(path.join(PROOFS, name), p.file, { flag: "wx", mode: 0o600 });
  let saved = false;
  try {
    return await (await db()).tx(async (q) => {
      const [l] = await q.query<{ created_at: Date }>("select l.created_at from leads l join registrations r on r.lead_no = l.no where l.no = $1 and r.company_id = $2", [no, b.company_id]);
      if (!l) return "This enquiry was not found.";
      // The same day is allowed, because a date has no time: admin compares the hours.
      if (p.date > isoDay(l.created_at)) return `The proof must be dated before the enquiry, ${fmt(l.created_at)}.`;
      const [r] = await q.query(
        `update registrations set status = 'disputed', disputed_at = now(), disputed_by = $3, proof_date = $4::date, proof_note = $5, proof_file = $6
         where lead_no = $1 and company_id = $2 and status = 'waiting' and due_at > now() returning lead_no`,
        [no, b.company_id, b.id, p.date, p.note, name]
      );
      if (!r) return "This enquiry was already answered, or the time to dispute has passed.";
      await event(q, no, { what: `${b.company} says this was already their buyer`, note: "Admin will decide. Keep working with the buyer as usual" });
      await logBuilder(q, b, "enquiry disputed", no);
      saved = true;
      return null;
    });
  } catch (e) {
    saved = false;
    throw e;
  } finally {
    if (!saved) await fs.unlink(path.join(PROOFS, name)).catch(() => undefined);
  }
}

/** Admin only: the caller checks. */
export async function readProof(me: Staff, no: number) {
  const d = await db();
  const [r] = await d.query<{ proof_file: string }>("select proof_file from registrations where lead_no = $1 and proof_file is not null", [no]);
  if (!r) return null;
  await d.query("insert into activity_log (staff_id, action, record) values ($1,'proof viewed',$2)", [me.id, leadCode(no)]);
  return { name: `proof-${leadCode(no)}${path.extname(r.proof_file)}`, bytes: await fs.readFile(path.join(PROOFS, path.basename(r.proof_file))) };
}

/* ---------- Visits, bookings, properties ---------- */

export async function builderVisits(b: Builder) {
  const rows = await (await db()).query<Row>(
    `select ${COLS} ${FROM} where r.company_id = $1 and r.status in ('waiting','accepted') and l.stage = 'Visit booked' and l.visit_at >= $2 order by l.visit_at limit 200`, [b.company_id, istDay()]);
  return rows.map(view).map((e) => ({ ...e, confirmed: !!e.visit_ok_at && +e.visit_ok_at === +e.visit_at! }));
}
/** `at` is the time the builder saw, so a visit that moved meanwhile is not confirmed by mistake. */
export async function confirmVisit(b: Builder, no: number, at: Date): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [r] = await q.query(
      `update registrations r set visit_ok_at = l.visit_at from leads l where l.no = r.lead_no and r.lead_no = $1 and r.company_id = $2 and r.status in ('waiting','accepted')
         and l.stage = 'Visit booked' and l.visit_at = $3 returning r.lead_no`, [no, b.company_id, at]);
    if (!r) return "This visit has changed. Please check the new time.";
    await event(q, no, { what: `${b.company} confirmed the visit`, note: fmt(at) });
    return null;
  });
}
export async function suggestVisit(b: Builder, no: number, at: Date | null): Promise<string | null> {
  if (!at || at < new Date()) return "Pick a date and time in the future.";
  return (await db()).tx(async (q) => {
    const [r] = await q.query<{ no: number }>("select l.no from registrations r join leads l on l.no = r.lead_no where r.lead_no = $1 and r.company_id = $2 and r.status in ('waiting','accepted') and l.stage = 'Visit booked'", [no, b.company_id]);
    if (!r) return "This visit has changed. Please refresh the page.";
    await event(q, no, { what: `${b.company} asks for another visit time`, note: `${fmt(at)}. Check with the buyer, then save the new time` });
    return null;
  });
}
export async function builderBookings(b: Builder) {
  return (await (await db()).query<Row>(`select ${COLS} ${FROM} where r.company_id = $1 and r.status = 'accepted' and l.stage = 'Booked' order by l.booked_at desc limit 200`, [b.company_id])).map(view);
}
export async function builderProperties(b: Builder) {
  return (await db()).query<{ project: string; enquiries: number }>(
    "select p.project, (select count(*) from registrations r join leads l on l.no = r.lead_no where r.company_id = p.company_id and l.project = p.project)::int as enquiries from property_builders p where p.company_id = $1 order by p.project", [b.company_id]);
}

/* ---------- Email alerts. They never contain the buyer's number. WhatsApp joins when its key is connected. ---------- */

export async function mailBuilder(companyId: string, subject: string, text: string) {
  try {
    if (!(await mailReady())) return;
    const users = await (await db()).query<{ email: string }>("select u.email from builder_users u join builder_companies c on c.id = u.company_id where c.id = $1 and u.active and c.active", [companyId]);
    const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/builder`;
    await Promise.all(users.map((u) => sendMail({ to: u.email, subject, text: `${text}\n\nOpen the builder portal: ${link}` })));
  } catch (e) {
    console.error("[builder] alert email failed", (e as Error).message);
  }
}
export const enquiryMail = (companyId: string, no: number, project?: string) =>
  mailBuilder(companyId, `New enquiry ${leadCode(no)}`, `You have a new enquiry${project ? ` for ${getProject(project)?.name ?? "your property"}` : ""}. Lead ID: ${leadCode(no)}.\nAccept it to open the buyer's number, or tell us if the buyer was already yours.`);
