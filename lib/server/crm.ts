/** Leads: saving, duplicate check, assignment, calls, stages, upload and export. */

import type { Attribution } from "@/lib/attribution";
import { PROJECTS, getProject } from "@/lib/data";
import { RESULTS, STAGES, isClosed, leadCode, type Result, type Stage } from "@/lib/crm";
import { db, decrypt, encrypt, keyedHash, type Queryable } from "./pg";
import { earn } from "./coins";
import { bookByStaff, dropWaiting, type BookingInput } from "./bookings";
import { builderOf, register, renewCredit } from "./registrations";
import type { Staff } from "./staff";
import { FIRST_CALL_MINUTES, isoDay, istDay, istMonth, workingTime } from "./time";

export interface LeadInput {
  kind: string;
  name: string;
  phone: string;
  project?: string;
  unit?: string;
  service?: string;
  city?: string;
  when?: string;
  message?: string;
  sourcePage?: string;
  attribution: Attribution;
  /** the builder named on the form, when the buyer ticked the box to share with them */
  shareWith?: string;
}
export interface Lead extends LeadInput {
  /** e.g. PG-1001 */
  id: string;
  createdAt: string;
  /** true when this phone already enquired about the same thing; `id` is the first enquiry's id */
  repeat: boolean;
  /** company id, when this enquiry was just sent to a builder */
  sentTo?: string;
}
export interface LeadRow {
  no: number;
  name: string;
  kind: string;
  source: string;
  project: string | null;
  unit: string | null;
  service: string | null;
  city: string | null;
  message: string | null;
  source_page: string | null;
  attribution: Attribution;
  consent: string;
  stage: Stage;
  lost_reason: string | null;
  staff_id: string | null;
  bdm: string | null;
  visit_at: Date | null;
  next_at: Date | null;
  first_call_at: Date | null;
  created_at: Date;
  forecast: "bucket" | "commit" | null;
  /** yyyy-mm */
  forecast_month: string | null;
  deal_lakh: number | null;
}
export interface LeadEvent {
  id: number;
  type: string;
  data: Record<string, string | undefined>;
  at: Date;
  by: string | null;
}

const COLS = `l.no::int as no, l.name, l.kind, l.source, l.project, l.unit, l.service, l.city, l.message, l.source_page, l.attribution, l.consent,
  l.stage, l.lost_reason, l.staff_id, l.visit_at, l.next_at, l.first_call_at, l.created_at, s.name as bdm,
  l.forecast, to_char(l.forecast_month, 'YYYY-MM') as forecast_month, l.deal_lakh::float8 as deal_lakh`;
const FROM = "from leads l left join staff s on s.id = l.staff_id";
const OPEN = "l.stage not in ('Booked','Lost')";

/** The active BDM covering this project's area who has the fewest open leads. Nobody covers it → admin assigns. */
async function pickBdm(q: Queryable, project?: string) {
  const area = project && getProject(project)?.locality;
  if (!area) return null;
  const [s] = await q.query<{ id: string }>(
    `select s.id from staff s where s.role = 'bdm' and s.active and s.areas ? $1
     order by (select count(*) from leads l where l.staff_id = s.id and ${OPEN}), s.created_at limit 1`,
    [area]
  );
  return s?.id ?? null;
}

/**
 * One phone number + one project (or service, city, enquiry type) = one lead. The first source keeps the credit and
 * later enquiries are added to its history. The database's unique rule decides, so two at once still make one lead.
 */
export async function insertLead(q: Queryable, l: LeadInput, source: string, consent: string, by?: Staff) {
  const phoneHash = await keyedHash(l.phone);
  const subject = l.project ?? l.service ?? l.city ?? l.kind;
  const [row] = await q.query<{ no: number; created_at: Date }>(
    `insert into leads (name, phone_enc, phone_hash, subject, kind, source, project, unit, service, city, message, source_page, attribution, consent, staff_id, visit_at, next_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17)
     on conflict (phone_hash, subject) do nothing returning no::int as no, created_at`,
    [l.name, await encrypt(l.phone), phoneHash, subject, l.kind, source, l.project ?? null, l.unit ?? null, l.service ?? null, l.city ?? null, l.message ?? null,
      l.sourcePage ?? null, JSON.stringify(l.attribution), consent, await pickBdm(q, l.project), l.when ? new Date(l.when) : null, workingTime(FIRST_CALL_MINUTES)]
  );
  const no = row?.no ?? (await q.query<{ no: number }>("select no::int as no from leads where phone_hash = $1 and subject = $2", [phoneHash, subject]))[0].no;
  await q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,$3,$4::jsonb)", [
    no, by?.id ?? null, row ? "created" : "repeat",
    JSON.stringify({ source, kind: l.kind, unit: l.unit, when: l.when, message: l.message, campaign: l.attribution.utm?.utm_campaign, cp: l.attribution.cp }),
  ]);
  return { no, repeat: !row, createdAt: row?.created_at ?? new Date() };
}

export const toLead = (input: LeadInput, r: { no: number; repeat: boolean; createdAt: Date }): Lead => ({ ...input, id: leadCode(r.no), createdAt: new Date(r.createdAt).toISOString(), repeat: r.repeat });

/** An enquiry from the website. Resolves only once it is saved. */
export async function saveLead(input: LeadInput): Promise<Lead> {
  const r = await (await db()).tx(async (q) => {
    const saved = await insertLead(q, input, "Website", "Website form: terms, privacy policy and a call from PropGuroo");
    // Shared only with the builder the buyer saw on the form.
    const builder = input.shareWith && input.project && getProject(input.project) ? await builderOf(q, input.project) : null;
    const sent = builder?.name === input.shareWith && builder && (await register(q, saved.no, builder, `Website form: the buyer ticked "Share my details with ${builder.name}"`));
    return { ...saved, sentTo: sent ? builder.id : undefined };
  });
  return { ...toLead(input, r), sentTo: r.sentTo };
}

/* ---------- Reading. A BDM only ever gets their own leads: every query goes through scope(). ---------- */

function scope(me: Staff, params: unknown[]) {
  if (me.role === "admin") return "true";
  params.push(me.id);
  return `l.staff_id = $${params.length}`;
}

export interface Filter {
  q?: string;
  source?: string;
  stage?: string;
  bdm?: string;
  view?: string;
}
const VIEWS: Record<string, string> = {
  unassigned: `l.staff_id is null and ${OPEN}`,
  overdue: `l.next_at < now() and ${OPEN}`,
  missed: `l.first_call_at is null and l.next_at < now() and ${OPEN}`,
};

export async function listLeads(me: Staff, f: Filter, page = 1, size = 50) {
  const p: unknown[] = [];
  const where = [scope(me, p)];
  const add = (sql: string, v: unknown) => {
    p.push(v);
    where.push(sql.replaceAll("?", `$${p.length}`));
  };
  if (f.source) add("l.source = ?", f.source);
  if (f.stage) add("l.stage = ?", f.stage);
  if (f.bdm && /^[0-9a-f-]{36}$/.test(f.bdm)) add("l.staff_id = ?", f.bdm);
  if (f.view && Object.hasOwn(VIEWS, f.view)) where.push(VIEWS[f.view]);
  const q = f.q?.trim();
  if (q) {
    const phone = cleanPhone(q);
    const no = /^(?:pg-?)?(\d{4,8})$/i.exec(q);
    if (phone) add("l.phone_hash = ?", await keyedHash(phone));
    else if (no) add("l.no = ?", Number(no[1]));
    else add("strpos(lower(l.name), lower(?)) > 0", q);
  }
  const d = await db();
  const sql = `${FROM} where ${where.join(" and ")}`;
  const [{ n }] = await d.query<{ n: number }>(`select count(*)::int as n ${sql}`, p);
  const rows = await d.query<LeadRow>(`select ${COLS} ${sql} order by l.created_at desc, l.no desc limit ${size} offset ${(Math.max(1, page) - 1) * size}`, p);
  return { rows, total: n };
}

/** A BDM's open leads (admin: everyone's), most urgent first. */
export async function openLeads(me: Staff) {
  const p: unknown[] = [];
  return (await db()).query<LeadRow>(`select ${COLS} ${FROM} where ${scope(me, p)} and ${OPEN} order by l.next_at nulls first limit 500`, p);
}

export async function pipeline(me: Staff) {
  const p: unknown[] = [];
  const w = scope(me, p);
  const d = await db();
  const counts = await d.query<{ stage: Stage; n: number }>(`select l.stage, count(*)::int as n from leads l where ${w} group by 1`, p);
  const rows = await d.query<LeadRow>(
    `select * from (select ${COLS}, row_number() over (partition by l.stage order by l.created_at desc) as rn ${FROM} where ${w}) x where rn <= 25 order by rn`, p);
  return STAGES.map((stage) => ({ stage, n: counts.find((c) => c.stage === stage)?.n ?? 0, rows: rows.filter((r) => r.stage === stage) }));
}

/** One lead with its phone number. Every view of a number is logged. */
export async function openLead(me: Staff, no: number) {
  const d = await db();
  const p: unknown[] = [no];
  const [row] = await d.query<LeadRow & { phone_enc: string }>(`select ${COLS}, l.phone_enc ${FROM} where l.no = $1 and ${scope(me, p)}`, p);
  if (!row) return null;
  await d.query("insert into activity_log (staff_id, action, record) values ($1,'phone viewed',$2)", [me.id, leadCode(no)]);
  const events = await d.query<LeadEvent>(
    "select e.id::int as id, e.type, e.data, e.at, s.name as by from lead_events e left join staff s on s.id = e.staff_id where e.lead_no = $1 order by e.at desc, e.id desc limit 200", [no]);
  const { phone_enc, ...lead } = row;
  return { lead, phone: await decrypt(phone_enc), events };
}

/* ---------- Working a lead ---------- */

export interface CallInput {
  result: string;
  stage: string;
  note: string;
  lostReason: string;
  next: Date | null;
  /** needed when the stage is Booked */
  booking: BookingInput | null;
}

/** Saves a call. Returns an error message, or null when saved. A builder's buyer becomes Booked only when the builder confirms. */
export async function recordCall(me: Staff, no: number, c: CallInput): Promise<string | null> {
  if (!RESULTS.includes(c.result as Result)) return "Choose how the call went.";
  if (!STAGES.includes(c.stage as Stage)) return "Choose a stage.";
  const closed = isClosed(c.stage);
  if (c.stage === "Lost" && c.lostReason.length < 3) return "Write why the lead was lost.";
  // An unanswered call is tried again the same day unless the BDM picks a time.
  let next = closed ? null : (c.next ?? (c.result === "No answer" ? workingTime(120) : null));
  if (!closed && !next) return "Pick the next date and time.";
  if (next && next < new Date()) return "The next date must be in the future.";
  return (await db()).tx(async (q) => {
    const p: unknown[] = [no];
    const [old] = await q.query<{ no: number; stage: string; project: string | null; unit: string | null; created_at: Date; phone_hash: string }>(`select l.no::int as no, l.stage, l.project, l.unit, l.created_at, l.phone_hash from leads l where l.no = $1 and ${scope(me, p)} for update`, p);
    if (!old) return "This lead is not yours.";
    if (old.stage === "Booked" && c.stage !== "Booked") return "This lead is booked. Ask an admin to cancel the booking first.";
    let stage = c.stage;
    if (c.stage === "Booked" && old.stage !== "Booked") {
      if (!c.booking) return "Enter the booking price.";
      const r = await bookByStaff(q, me, old, c.booking);
      if ("error" in r) return r.error;
      if (r.waiting) [stage, next] = ["Negotiation", new Date(+istDay(1) + 10.5 * 3600_000)];
    }
    if (c.stage === "Lost") await dropWaiting(q, no, c.lostReason);
    await q.query(
      `update leads set stage = $2, lost_reason = $3, next_at = $4, first_call_at = coalesce(first_call_at, now()),
         visit_at = case when $2 = 'Visit booked' then $4 else visit_at end, deal_lakh = coalesce($5, deal_lakh) where no = $1`,
      [no, stage, stage === "Lost" ? c.lostReason : null, next, old.stage !== "Booked" && c.stage === "Booked" ? c.booking!.price : null]
    );
    await q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,'call',$3::jsonb)", [
      no, me.id, JSON.stringify({ result: c.result, from: old.stage, to: stage, note: c.note || undefined, lostReason: c.stage === "Lost" ? c.lostReason : undefined, next: next?.toISOString() }),
    ]);
    if (c.stage === "Visited") await renewCredit(q, no);
    if (c.stage === "Visit booked" && old.project) await earn(q, "visit", old.project, old.phone_hash);
    return null;
  });
}

export async function assignLead(admin: Staff, no: number, staffId: string) {
  if (!/^[0-9a-f-]{36}$/.test(staffId)) return;
  await (await db()).tx(async (q) => {
    const [to] = await q.query<{ name: string }>("select name from staff where id = $1 and active", [staffId]);
    if (!to) return;
    const [l] = await q.query("update leads set staff_id = $2 where no = $1 and staff_id is distinct from $2 returning no", [no, staffId]);
    if (l) await q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,'assigned',$3::jsonb)", [no, admin.id, JSON.stringify({ to: to.name })]);
  });
}

/** The BDM's promise for a deal: bucket = likely to close, commit = promised. Returns an error message, or null. */
export async function setForecast(me: Staff, no: number, f: { forecast: string; month: string; deal: number | null }): Promise<string | null> {
  const on = f.forecast === "bucket" || f.forecast === "commit";
  if (f.forecast && !on) return "Choose a forecast.";
  if (on && !/^\d{4}-(0[1-9]|1[0-2])$/.test(f.month)) return "Choose the month it should close.";
  if (on && f.month < isoDay(new Date()).slice(0, 7)) return "The closing month cannot be in the past.";
  if (on && !f.deal) return "Enter the expected price.";
  return (await db()).tx(async (q) => {
    const p: unknown[] = [no, on ? f.forecast : null, on ? `${f.month}-01` : null, f.deal];
    const [l] = await q.query(`update leads l set forecast = $2, forecast_month = $3::date, deal_lakh = coalesce($4, l.deal_lakh) where l.no = $1 and ${OPEN} and ${scope(me, p)} returning l.no`, p);
    if (!l) return "This lead is closed or not yours.";
    await q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,'forecast',$3::jsonb)", [no, me.id, JSON.stringify(on ? { forecast: f.forecast, month: f.month, deal: String(f.deal) } : { forecast: "none" })]);
    return null;
  });
}

/* ---------- Upload ---------- */

export function cleanPhone(v: string) {
  const d = v.replace(/[\s()+-]/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
const YES = new Set(["yes", "y", "true", "1"]);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export interface UploadRow {
  name: string;
  phone: string;
  project: string;
  source: string;
  consent: string;
  note: string;
}
export interface UploadResult {
  added: number;
  repeats: number;
  problems: { row: number; reason: string }[];
}

export async function importLeads(me: Staff, rows: { row: number; data: UploadRow }[], consent: string): Promise<UploadResult> {
  const out: UploadResult = { added: 0, repeats: 0, problems: [] };
  const good: LeadInput[] = [];
  const sources: string[] = [];
  for (const { row, data } of rows) {
    const phone = cleanPhone(data.phone);
    const project = data.project && PROJECTS.find((p) => norm(p.name) === norm(data.project) || p.slug === data.project.toLowerCase());
    const reason =
      data.name.length < 2 || data.name.length > 80 ? "Name is missing or too long"
      : !phone ? "Phone number is not a valid 10-digit mobile"
      : !YES.has(data.consent.toLowerCase()) ? "Consent is not “yes”"
      : data.project && !project ? `Project “${data.project.slice(0, 60)}” was not found`
      : "";
    if (reason) out.problems.push({ row, reason });
    else {
      good.push({ kind: "upload", name: data.name, phone: phone!, project: project ? project.slug : undefined, message: data.note.slice(0, 1000) || undefined, attribution: {} });
      sources.push(data.source.slice(0, 40) || "Excel");
    }
  }
  await (await db()).tx(async (q) => {
    for (const [i, l] of good.entries()) {
      const r = await insertLead(q, l, sources[i], consent, me);
      if (r.repeat) out.repeats++;
      else out.added++;
    }
    await q.query("insert into activity_log (staff_id, action, data) values ($1,'leads uploaded',$2::jsonb)", [me.id, JSON.stringify({ added: out.added, repeats: out.repeats, problems: out.problems.length })]);
  });
  return out;
}

/* ---------- Dashboard and export (admin only: callers check the role) ---------- */

export async function dashboard() {
  const d = await db();
  const today = istDay();
  const [totals, sources, team] = await Promise.all([
    d.query<{ today: number; overdue: number; missed: number; unassigned: number; visits: number; booked: number }>(
      `select count(*) filter (where l.created_at >= $1)::int as today,
         count(*) filter (where ${VIEWS.overdue})::int as overdue,
         count(*) filter (where ${VIEWS.missed})::int as missed,
         count(*) filter (where ${VIEWS.unassigned})::int as unassigned,
         count(*) filter (where l.stage = 'Visit booked' and l.visit_at >= $1 and l.visit_at < $2)::int as visits,
         count(*) filter (where l.booked_at >= $3)::int as booked
       from leads l`,
      [today, istDay(7), istMonth()]
    ),
    d.query<{ source: string; n: number }>("select source, count(*)::int as n from leads where created_at >= $1 group by 1 order by 2 desc, 1", [today]),
    d.query<{ id: string; name: string; open: number; overdue: number; booked: number }>(
      `select s.id, s.name, count(l.no) filter (where ${OPEN})::int as open, count(l.no) filter (where ${VIEWS.overdue})::int as overdue,
         count(l.no) filter (where l.stage = 'Booked')::int as booked
       from staff s left join leads l on l.staff_id = s.id where s.role = 'bdm' and s.active group by s.id order by s.name`
    ),
  ]);
  return { ...totals[0], sources, team };
}

/** Rows for the export file. The record of who exported is saved in the same step, so no export goes unlogged. */
export async function exportLeads(me: Staff, from: Date, to: Date, label: { from: string; to: string }) {
  const rows = await (await db()).tx(async (q) => {
    const r = await q.query<LeadRow & { phone_enc: string }>(`select ${COLS}, l.phone_enc ${FROM} where l.created_at >= $1 and l.created_at < $2 order by l.no`, [from, to]);
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'export','Leads',$2::jsonb)", [me.id, JSON.stringify({ ...label, rows: r.length })]);
    return r;
  });
  return Promise.all(rows.map(async ({ phone_enc, ...l }) => ({ ...l, phone: await decrypt(phone_enc) })));
}
