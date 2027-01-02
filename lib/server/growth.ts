/**
 * Property reports: the builder pays and uploads papers → Claude drafts → the team checks, corrects and decides →
 * the PDF goes to the builder. A builder can read a report only in the state "ready".
 */

import crypto from "node:crypto";
import { knownProject } from "@/lib/data";
import { PAPERS, cleanReport, emptyReport, reportCode, reportProblems, type Hints, type Paper, type Report, type ReportState } from "@/lib/report";
import type { Builder } from "./builders";
import { payForReport, returnReportCoins } from "./coins";
import { readPaper } from "./listings";
import { db, decrypt, encrypt, type Queryable } from "./pg";
import { DraftError, claudeDraft, type About } from "./reportDraft";
import { reportPdf } from "./reportPdf";
import type { Staff } from "./staff";
import { fmtDay, isoDay } from "./time";

const UUID = /^[0-9a-f-]{36}$/;
const J = JSON.stringify;
const log = (q: Queryable, me: Staff, action: string, no: number, data: object = {}) =>
  q.query("insert into activity_log (staff_id, action, record, data) values ($1,$2,$3,$4::jsonb)", [me.id, action, reportCode(no), J(data)]);

/* ---------- Builder side ---------- */

/** Properties of this company that say where they are, with papers that were already uploaded for them. */
export async function reportChoices(b: Builder): Promise<{ slug: string; name: string; papers: Paper[] }[]> {
  const rows = await (await db()).query<{ slug: string; docs: Paper[] | null }>(
    "select p.project as slug, coalesce(l.draft, l.approved)->'docs' as docs from property_builders p left join listings l on l.slug = p.project where p.company_id = $1 order by p.project", [b.company_id]);
  return rows.flatMap((r) => {
    const p = knownProject(r.slug);
    return p?.locality ? [{ slug: r.slug, name: p.name, papers: PAPERS.flatMap(({ kind }) => (r.docs ?? []).filter((d) => d.kind === kind).slice(-1).map((d) => ({ kind, id: d.id, name: d.name }))) }] : [];
  });
}

/** `id` is made with the form, so sending the same form twice makes and charges one report. */
export async function orderReport(b: Builder, r: { id: string; slug: string; phone: string | null; papers: Record<string, string> }): Promise<{ error: string } | { no: number; name: string; fresh: boolean }> {
  if (!UUID.test(r.id)) return { error: "Please reload the page." };
  if (!r.phone) return { error: "Enter a valid 10-digit WhatsApp number." };
  const phone = await encrypt(r.phone);
  return (await db()).tx(async (q) => {
    const [mine] = await q.query("select 1 from property_builders where project = $1 and company_id = $2", [r.slug, b.company_id]);
    const p = mine ? knownProject(r.slug) : undefined;
    if (!p?.locality) return { error: "Choose a property." };
    const files = new Map((await q.query<{ id: string; name: string }>("select id, name from listing_files where slug = $1 and kind = 'document'", [r.slug])).map((f) => [f.id, f.name]));
    const papers: Paper[] = [];
    for (const { kind, needed } of PAPERS) {
      const id = r.papers[kind];
      if (id && files.has(id)) papers.push({ kind, id, name: files.get(id)! });
      else if (needed) return { error: `Add the ${kind.startsWith("RERA") ? kind : kind.toLowerCase()}.` };
    }
    // Waits for the same form sent twice, then finds the first one.
    await q.query("select pg_advisory_xact_lock(hashtext($1))", [`report:${r.id}`]);
    const [old] = await q.query<{ no: number; company_id: string }>("select no::int as no, company_id from property_reports where id = $1", [r.id]);
    if (old) return old.company_id === b.company_id ? { no: old.no, name: p.name, fresh: false } : { error: "Please reload the page." };
    const unpaid = await payForReport(q, b, r.slug, r.id);
    if (unpaid) return { error: unpaid };
    const about: About = { name: p.name, area: p.locality, builder: b.company, rera: p.rera.includes("[") ? "" : p.rera, status: p.status, possession: p.possession.includes("[") ? "" : p.possession };
    const [n] = await q.query<{ no: number }>(
      "insert into property_reports (id, company_id, builder_user_id, project, about, phone_enc, papers, content) values ($1,$2,$3,$4,$5::jsonb,$6,$7::jsonb,$8::jsonb) returning no::int as no",
      [r.id, b.company_id, b.id, r.slug, J(about), phone, J(papers), J(emptyReport())]);
    await q.query("insert into activity_log (builder_user_id, action, record, data) values ($1,'report ordered',$2,$3::jsonb)", [b.id, reportCode(n.no), J({ project: r.slug })]);
    return { no: n.no, name: p.name, fresh: true };
  });
}

export interface MyReport {
  id: string;
  no: number;
  name: string;
  state: ReportState;
  created_at: Date;
  approved_at: Date | null;
  sent_at: Date | null;
  fail_reason: string | null;
}
/** Never the content, the hints or a draft problem: those are the team's until the report is ready. */
export async function myReports(b: Builder): Promise<MyReport[]> {
  return (await db()).query<MyReport>("select id, no::int as no, about->>'name' as name, state, created_at, approved_at, sent_at, fail_reason from property_reports where company_id = $1 order by no desc limit 100", [b.company_id]);
}

/* ---------- Claude's draft, in the background ---------- */

/** A draft that runs longer than this was cut off, for example by a restart of the server. */
const STALE = "interval '30 minutes'";

export async function draftReport(id: string) {
  const d = await db();
  const run = crypto.randomUUID();
  const [r] = await d.query<{ about: About; papers: Paper[] }>(`update property_reports set run = $2, run_at = now(), draft_error = null where id = $1 and state = 'drafting' and (run is null or run_at < now() - ${STALE}) returning about, papers`, [id, run]);
  if (!r) return;
  // Only the run that is still current may save, so a late answer never overwrites the team's work.
  const done = (content: Report | null, hints: Hints | null, error: string | null) =>
    d.query("update property_reports set state = 'checking', run = null, content = coalesce($3::jsonb, content), hints = coalesce($4::jsonb, hints), draft_error = $5, rev = rev + 1 where id = $1 and run = $2 and state = 'drafting'", [id, run, content && J(content), hints && J(hints), error]);
  try {
    const files = await Promise.all(r.papers.map(async (p) => ({ kind: p.kind, ...(await readPaper(p.id)) })));
    const out = await claudeDraft(r.about, files, fmtDay(isoDay(new Date())));
    await done(out.content, out.hints, null);
  } catch (e) {
    if (!(e instanceof DraftError)) console.error("[report] draft failed", (e as Error).message);
    await done(null, null, e instanceof DraftError ? e.message : "The draft could not be made. Please ask again, or write the report yourself.");
  }
}

/* ---------- The team. Admin only: callers check the role. ---------- */

interface Row {
  id: string;
  no: number;
  company: string;
  company_id: string;
  project: string;
  about: About;
  papers: Paper[];
  state: ReportState;
  stale: boolean;
  draft_error: string | null;
  content: Report;
  hints: Hints | null;
  rev: number;
  approved_at: Date | null;
  sent_at: Date | null;
  fail_reason: string | null;
  created_at: Date;
  by: string;
}
const COLS = `r.id, r.no::int as no, c.name as company, r.company_id, r.project, r.about, r.papers, r.state, (r.state = 'drafting' and coalesce(r.run_at, r.created_at) < now() - ${STALE}) as stale, r.draft_error, r.content, r.hints, r.rev, r.approved_at, r.sent_at, r.fail_reason, r.created_at, u.name as by`;
const FROM = "from property_reports r join builder_companies c on c.id = r.company_id join builder_users u on u.id = r.builder_user_id";

export type ReportLine = Omit<Row, "content" | "hints" | "papers">;
export async function listReports(): Promise<ReportLine[]> {
  return (await db()).query<Row>(`select ${COLS} ${FROM} order by (r.state in ('ready','failed') and (r.sent_at is not null or r.state = 'failed')), case when r.state in ('ready','failed') and (r.sent_at is not null or r.state = 'failed') then -r.no else r.no end limit 200`);
}
/** Waiting for a person: to check, to send, or stuck. */
export async function countReports() {
  const [r] = await (await db()).query<{ n: number }>(`select count(*)::int as n from property_reports where state = 'checking' or (state = 'ready' and sent_at is null) or (state = 'drafting' and coalesce(run_at, created_at) < now() - ${STALE})`);
  return r.n;
}
export async function openReport(id: string): Promise<(Row & { phone: string }) | null> {
  if (!UUID.test(id)) return null;
  const [r] = await (await db()).query<Row & { phone_enc: string }>(`select ${COLS}, r.phone_enc ${FROM} where r.id = $1`, [id]);
  if (!r) return null;
  const { phone_enc, ...rest } = r;
  return { ...rest, phone: await decrypt(phone_enc) };
}

const CHANGED = "Someone else changed this report meanwhile. Please reload the page.";
async function locked(q: Queryable, id: string, state: ReportState, rev?: number) {
  const [r] = await q.query<{ no: number; rev: number; content: Report; company_id: string; project: string; about: About }>("select no::int as no, rev, content, company_id, project, about from property_reports where id = $1 and state = $2 for update", [id, state]);
  return r && (rev === undefined || r.rev === rev) ? r : null;
}

export async function saveReport(me: Staff, id: string, rev: number, input: unknown): Promise<{ error: string } | { rev: number }> {
  return (await db()).tx(async (q) => {
    const r = await locked(q, id, "checking", rev);
    if (!r) return { error: CHANGED };
    await q.query("update property_reports set content = $2::jsonb, rev = rev + 1 where id = $1", [id, J(cleanReport(input))]);
    await log(q, me, "report corrected", r.no);
    return { rev: rev + 1 };
  });
}

/** Throws away what is there now and asks Claude again. The caller starts draftReport() after this. */
export async function askAgain(me: Staff, id: string): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [r] = await q.query<{ no: number }>(
      `update property_reports set state = 'drafting', run = null, run_at = null, draft_error = null, rev = rev + 1 where id = $1 and (state = 'checking' or (state = 'drafting' and coalesce(run_at, created_at) < now() - ${STALE})) returning no::int as no`, [id]);
    if (!r) return CHANGED;
    await log(q, me, "report draft asked again", r.no);
    return null;
  });
}

type Told = { error: string } | { company: string; name: string };
export async function approveReport(me: Staff, id: string, rev: number, checked: boolean): Promise<Told> {
  if (!checked) return { error: "Confirm that you checked this report against PropGuroo's own data." };
  return (await db()).tx(async (q) => {
    const r = await locked(q, id, "checking", rev);
    if (!r) return { error: CHANGED };
    const bad = reportProblems(r.content);
    if (bad.length) return { error: bad[0] };
    await q.query("update property_reports set state = 'ready', approved_at = now(), approved_by = $2, sent_at = null, sent_by = null, rev = rev + 1 where id = $1", [id, me.id]);
    await log(q, me, "report approved", r.no, { past: r.content.past.good, future: r.content.future.good, content: r.content });
    return { company: r.company_id, name: r.about.name };
  });
}

/** For a mistake found after approval. The builder cannot open it until it is approved again. */
export async function reopenReport(me: Staff, id: string): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const r = await locked(q, id, "ready");
    if (!r) return CHANGED;
    await q.query("update property_reports set state = 'checking', approved_at = null, approved_by = null, sent_at = null, sent_by = null, rev = rev + 1 where id = $1", [id]);
    await log(q, me, "report opened again", r.no);
    return null;
  });
}

export async function markSent(me: Staff, id: string): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const r = await locked(q, id, "ready");
    if (!r) return CHANGED;
    const [ok] = await q.query("update property_reports set sent_at = now(), sent_by = $2 where id = $1 and sent_at is null returning id", [id, me.id]);
    if (ok) await log(q, me, "report sent on WhatsApp", r.no);
    return null;
  });
}

/** The report cannot be made: its coins go back. */
export async function failReport(me: Staff, id: string, reason: string): Promise<Told> {
  if (reason.length < 5) return { error: "Write the reason. The builder will see it." };
  return (await db()).tx(async (q) => {
    const r = (await locked(q, id, "checking")) ?? (await locked(q, id, "drafting"));
    if (!r) return { error: CHANGED };
    await q.query("update property_reports set state = 'failed', run = null, fail_reason = $2, rev = rev + 1 where id = $1", [id, reason]);
    await returnReportCoins(q, r.company_id, r.project, id, me.id);
    await log(q, me, "report not made", r.no, { reason });
    return { company: r.company_id, name: r.about.name };
  });
}

/* ---------- The PDF. For a builder: only their own, and only when it is ready. ---------- */

export async function pdfOf(who: { staff: Staff } | { builder: Builder }, id: string) {
  if (!UUID.test(id)) return null;
  const company = "builder" in who ? who.builder.company_id : null;
  const [r] = await (await db()).query<{ no: number; about: About; content: Report; state: ReportState; approved_at: Date | null }>(
    "select no::int as no, about, content, state, approved_at from property_reports where id = $1 and state <> 'failed' and ($2::uuid is null or (company_id = $2 and state = 'ready'))", [id, company]);
  if (!r) return null;
  const draft = r.state !== "ready";
  return { name: `PropGuroo-report-${reportCode(r.no)}${draft ? "-draft" : ""}.pdf`, bytes: await reportPdf({ code: reportCode(r.no), about: r.about, content: r.content, date: fmtDay(isoDay(r.approved_at ?? new Date())), draft }) };
}
