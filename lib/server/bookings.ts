/**
 * Bookings: one per lead. The BDM or the builder records it, and the builder confirms it: only then is the lead
 * "Booked". A property without a builder login has nobody to ask, so there the record counts at once.
 * Admin then claims the commission and marks it paid. A BDM never sees commission.
 */

import type { BookingState, Commission } from "@/lib/booking";
import { exact, rupees } from "@/lib/booking";
import { knownProject } from "@/lib/data";
import { leadCode } from "@/lib/crm";
import type { Builder } from "./builders";
import { db, type Queryable } from "./pg";
import { builderOf, shortName } from "./registrations";
import type { Staff } from "./staff";
import { fmtDay, isoDay, istDay, workingTime } from "./time";

export interface BookingInput {
  /** slug of the home type */
  unit: string;
  /** flat or plot number */
  home: string;
  /** in lakh */
  price: number | null;
  /** yyyy-mm-dd */
  date: string;
}
interface LeadForBooking {
  no: number;
  project: string | null;
  unit: string | null;
  created_at: Date;
}
const event = (q: Queryable, no: number, by: { staff?: string }, what: string, note?: string) =>
  q.query("insert into lead_events (lead_no, staff_id, type, data) values ($1,$2,'booking',$3::jsonb)", [no, by.staff ?? null, JSON.stringify({ what, note })]);
const log = (q: Queryable, by: { staff?: string; builder?: string }, action: string, no: number, data: object = {}) =>
  q.query("insert into activity_log (staff_id, builder_user_id, action, record, data) values ($1,$2,$3,$4,$5::jsonb)", [by.staff ?? null, by.builder ?? null, action, leadCode(no), JSON.stringify(data)]);

function check(l: LeadForBooking, b: BookingInput): { error: string } | { unit: string | null; words: string } {
  const units = (l.project && knownProject(l.project)?.units) || [];
  const unit = units.find((u) => u.slug === (b.unit || l.unit));
  if (!b.price) return { error: "Enter the booking price." };
  if (units.length && !unit) return { error: "Choose the home type." };
  if (!b.home) return { error: l.project ? "Enter the flat or plot number." : "Write what was booked." };
  if (!/^20\d\d-\d\d-\d\d$/.test(b.date) || Number.isNaN(Date.parse(b.date))) return { error: "Enter the booking date." };
  if (b.date > isoDay(new Date())) return { error: "The booking date cannot be in the future." };
  if (b.date < isoDay(istDay(-730))) return { error: "The booking date is more than two years ago." };
  return { unit: unit?.slug ?? null, words: `${[unit?.label, b.home].filter(Boolean).join(", ")}, ${exact(b.price)}, booked ${fmtDay(b.date)}` };
}

async function write(q: Queryable, l: LeadForBooking, b: BookingInput, unit: string | null, company: string | null, by: { staff?: string; builder?: string }) {
  const [r] = await q.query(
    `insert into bookings (lead_no, company_id, project, unit, home, price_lakh, booked_on, staff_id, builder_user_id) values ($1,$2,$3,$4,$5,$6,$7::date,$8,$9)
     on conflict (lead_no) do update set company_id = excluded.company_id, project = excluded.project, unit = excluded.unit, home = excluded.home, price_lakh = excluded.price_lakh, booked_on = excluded.booked_on,
       staff_id = excluded.staff_id, builder_user_id = excluded.builder_user_id, state = 'waiting', problem = null, cancel_reason = null, rev = bookings.rev + 1, created_at = now()
     where bookings.state <> 'confirmed' returning lead_no`,
    [l.no, company, l.project, unit, b.home, b.price, b.date, by.staff ?? null, by.builder ?? null]
  );
  return !!r;
}

/** The booking counts from here: the lead is Booked and the commission is due, with the builder's terms of this moment. */
async function confirm(q: Queryable, no: number) {
  await q.query(
    `update bookings b set state = 'confirmed', confirmed_at = now(), problem = null, commission = 'due',
       commission_rs = (select round(b.price_lakh * 1000 * c.commission_pct) from builder_companies c where c.id = b.company_id) where b.lead_no = $1`, [no]);
  await q.query(
    `update leads l set stage = 'Booked', lost_reason = null, next_at = null, deal_lakh = b.price_lakh,
       booked_at = case when b.booked_on = $2::date then now() else (b.booked_on + time '12:00') at time zone 'Asia/Kolkata' end
     from bookings b where b.lead_no = l.no and l.no = $1`, [no, isoDay(new Date())]);
}

/** Called by recordCall, inside its transaction, after it checked that the lead belongs to `me`. */
export async function bookByStaff(q: Queryable, me: Staff, l: LeadForBooking, b: BookingInput): Promise<{ error: string } | { waiting: boolean }> {
  const c = check(l, b);
  if ("error" in c) return c;
  const [reg] = await q.query<{ status: string; company_id: string; company: string }>(
    "select r.status, r.company_id, c.name as company from registrations r join builder_companies c on c.id = r.company_id where r.lead_no = $1", [l.no]);
  if (reg?.status === "closed") return { error: `${reg.company} showed that this was already their buyer, so a booking there is not ours.` };
  const builder = !reg && l.project ? await builderOf(q, l.project) : null;
  if (builder) return { error: `Share this lead with ${builder.name} first, because they confirm the booking.` };
  if (reg && b.date < isoDay(new Date(l.created_at))) return { error: "The booking date cannot be before the enquiry." };
  if (!(await write(q, l, b, c.unit, reg?.company_id ?? null, { staff: me.id }))) return { error: "This booking is already confirmed." };
  await event(q, l.no, { staff: me.id }, reg ? `Booking recorded, ${reg.company} has to confirm it` : "Booking recorded", c.words);
  await log(q, { staff: me.id }, "booking recorded", l.no, b);
  if (!reg) await confirm(q, l.no);
  return { waiting: !!reg };
}

/** A lead that is lost takes its unconfirmed booking with it. Call inside a transaction. */
export const dropWaiting = (q: Queryable, no: number, reason: string) =>
  q.query("update bookings set state = 'cancelled', cancel_reason = $2, problem = null, rev = rev + 1 where lead_no = $1 and state = 'waiting'", [no, reason]);

/* ---------- Builder side: every query has the company id in it ---------- */

const mine = (q: Queryable, b: Builder, no: number, rev: number) =>
  q.query<{ lead_no: number }>(
    `select k.lead_no from bookings k join registrations r on r.lead_no = k.lead_no where k.lead_no = $1 and k.company_id = $2 and r.company_id = $2 and r.status = 'accepted' and k.state = 'waiting' and k.rev = $3 for update of k`,
    [no, b.company_id, rev]);
const CHANGED = "This booking has changed. Please check it again.";

/** `rev` is the version the builder saw, so new figures are never confirmed by mistake. */
export async function confirmBooking(b: Builder, no: number, rev: number): Promise<string | null> {
  return (await db()).tx(async (q) => {
    if (!(await mine(q, b, no, rev)).length) return CHANGED;
    await confirm(q, no);
    await event(q, no, {}, `${b.company} confirmed the booking`, `By ${b.name}`);
    await log(q, { builder: b.id }, "booking confirmed", no);
    return null;
  });
}

export async function questionBooking(b: Builder, no: number, rev: number, note: string): Promise<string | null> {
  if (note.length < 5) return "Write what is wrong.";
  return (await db()).tx(async (q) => {
    if (!(await mine(q, b, no, rev)).length) return CHANGED;
    await q.query("update bookings set problem = $2, rev = rev + 1 where lead_no = $1", [no, note]);
    // Back on the BDM's list, soon.
    await q.query("update leads set next_at = $2 where no = $1 and stage not in ('Booked','Lost')", [no, workingTime(30)]);
    await event(q, no, {}, `${b.company} says the booking is not right`, note);
    await log(q, { builder: b.id }, "booking questioned", no, { note });
    return null;
  });
}

/** The builder's own record needs no second answer: they are the one who confirms. */
export async function bookByBuilder(b: Builder, no: number, input: BookingInput): Promise<string | null> {
  return (await db()).tx(async (q) => {
    const [l] = await q.query<LeadForBooking>(
      `select l.no::int as no, l.project, l.unit, l.created_at from leads l join registrations r on r.lead_no = l.no
       where l.no = $1 and r.company_id = $2 and r.status = 'accepted' and r.opened_at is not null for update of l`, [no, b.company_id]);
    if (!l) return "Accept this enquiry first.";
    const c = check(l, input);
    if ("error" in c) return c.error;
    if (input.date < isoDay(new Date(l.created_at))) return "The booking date cannot be before the enquiry.";
    const [old] = await q.query("select 1 from bookings where lead_no = $1 and state <> 'cancelled'", [no]);
    if (old) return "This booking is already recorded. See Visits and bookings.";
    if (!(await write(q, l, input, c.unit, b.company_id, { builder: b.id }))) return CHANGED;
    await confirm(q, no);
    await event(q, no, {}, `${b.company} recorded a booking`, `${c.words}. By ${b.name}`);
    await log(q, { builder: b.id }, "booking recorded", no, input);
    return null;
  });
}

interface Row {
  no: number;
  buyer: string;
  project: string | null;
  unit: string | null;
  home: string;
  price: number | null;
  booked_on: string;
  state: BookingState;
  problem: string | null;
  cancel_reason: string | null;
  rev: number;
  commission: Commission;
  commission_rs: number | null;
  claimed_on: string | null;
  paid_on: string | null;
}
const COLS = `k.lead_no::int as no, k.project, k.unit, k.home, k.price_lakh::float8 as price, to_char(k.booked_on, 'YYYY-MM-DD') as booked_on, k.state, k.problem, k.cancel_reason, k.rev,
  k.commission, k.commission_rs::float8 as commission_rs, to_char(k.claimed_on, 'YYYY-MM-DD') as claimed_on, to_char(k.paid_on, 'YYYY-MM-DD') as paid_on`;
const words = (r: { project: string | null; unit: string | null; home: string }) => {
  const p = r.project ? knownProject(r.project) : undefined;
  return { property: p?.name ?? r.project ?? "", homeWords: [p?.units.find((u) => u.slug === r.unit)?.label, r.home].filter(Boolean).join(", ") || "Not recorded" };
};

/** The builder's waiting and confirmed bookings. The full name only once the number is open, as in the enquiry list. */
export async function bookingsOf(b: Builder) {
  const rows = await (await db()).query<Row & { opened: boolean }>(
    `select ${COLS}, l.name as buyer, r.opened_at is not null as opened from bookings k join registrations r on r.lead_no = k.lead_no join leads l on l.no = k.lead_no where k.company_id = $1 and r.company_id = $1 and r.status = 'accepted' and k.state <> 'cancelled' order by k.booked_on desc, k.lead_no desc limit 300`, [b.company_id]);
  return rows.map((r) => ({ ...r, buyer: r.opened ? r.buyer : shortName(r.buyer), ...words(r) }));
}

/* ---------- Staff side ---------- */

/** Without commission, because a BDM may not see it. Callers check first that the lead belongs to the staff member. */
export async function bookingOf(no: number) {
  const [r] = await (await db()).query<Omit<Row, "buyer"> & { company: string | null; company_id: string | null }>(`select ${COLS}, c.name as company, k.company_id from bookings k left join builder_companies c on c.id = k.company_id where k.lead_no = $1`, [no]);
  if (!r) return null;
  const { home, unit, price, booked_on, state, problem, cancel_reason, rev, company, company_id } = r;
  return { home, unit, price, booked_on, state, problem, cancel_reason, rev, company, company_id, ...words(r) };
}

export const SHOW = { waiting: "k.state = 'waiting'", due: "k.state = 'confirmed' and k.commission = 'due'", claimed: "k.state = 'confirmed' and k.commission = 'claimed'", paid: "k.state = 'confirmed' and k.commission = 'paid'", cancelled: "k.state = 'cancelled'" } as const;
export type Show = keyof typeof SHOW;

/** Admin only, like everything below: the callers check the role. */
export async function listBookings(show?: Show) {
  const d = await db();
  const [rows, [totals]] = await Promise.all([
    d.query<Row & { company: string | null; bdm: string | null; credit_ended: boolean; status: string | null; pct: number | null }>(
      `select ${COLS}, l.name as buyer, c.name as company, c.commission_pct::float8 as pct, s.name as bdm, r.status,
         coalesce((r.credit_until at time zone 'Asia/Kolkata')::date < k.booked_on, false) as credit_ended
       from bookings k join leads l on l.no = k.lead_no left join builder_companies c on c.id = k.company_id left join registrations r on r.lead_no = k.lead_no left join staff s on s.id = l.staff_id
       where ${show ? SHOW[show] : "k.state <> 'cancelled'"} order by (k.state = 'waiting') desc, array_position(array['due','claimed','paid'], k.commission), k.booked_on desc, k.lead_no desc limit 300`),
    d.query<Record<`${Show}_n`, number> & { due_rs: number; claimed_rs: number; paid_rs: number }>(
      `select ${(Object.keys(SHOW) as Show[]).map((k) => `count(*) filter (where ${SHOW[k]})::int as ${k}_n`).join(", ")},
         ${(["due", "claimed", "paid"] as const).map((k) => `coalesce(sum(k.commission_rs) filter (where ${SHOW[k]}), 0)::float8 as ${k}_rs`).join(", ")} from bookings k`),
  ]);
  return { rows: rows.map((r) => ({ ...r, ...words(r) })), totals };
}

export async function countWaitingBookings() {
  const [r] = await (await db()).query<{ n: number }>("select count(*)::int as n from bookings where state = 'waiting'");
  return r.n;
}

/** For a builder who confirmed by phone or email. */
export async function confirmForBuilder(me: Staff, no: number, rev: number, how: string): Promise<string | null> {
  if (how.length < 5) return "Write how the builder confirmed it.";
  return (await db()).tx(async (q) => {
    const [r] = await q.query<{ status: string | null }>("select r.status from bookings k left join registrations r on r.lead_no = k.lead_no where k.lead_no = $1 and k.state = 'waiting' and k.rev = $2 for update of k", [no, rev]);
    if (!r) return CHANGED;
    if (r.status === "disputed") return "Decide the dispute about this buyer first.";
    await confirm(q, no);
    await event(q, no, { staff: me.id }, "Booking confirmed for the builder", how);
    await log(q, { staff: me.id }, "booking confirmed", no, { how });
    return null;
  });
}

/** The company to tell, when there is one. */
export async function cancelBooking(me: Staff, no: number, reason: string): Promise<{ error: string } | { company: string | null }> {
  if (reason.length < 5) return { error: "Write why it is cancelled." };
  return (await db()).tx(async (q) => {
    const [k] = await q.query<{ state: BookingState; commission: Commission; company_id: string | null }>("select state, commission, company_id from bookings where lead_no = $1 for update", [no]);
    if (!k || k.state === "cancelled") return { error: "This booking is already cancelled." };
    if (k.state === "confirmed" && k.commission !== "due") return { error: "The commission is already claimed. Undo that first." };
    await q.query("update bookings set state = 'cancelled', cancel_reason = $2, problem = null, commission_rs = null, rev = rev + 1 where lead_no = $1", [no, reason]);
    await q.query("update leads set stage = 'Negotiation', booked_at = null, next_at = $2 where no = $1 and stage = 'Booked'", [no, workingTime(30)]);
    await event(q, no, { staff: me.id }, "Booking cancelled", reason);
    await log(q, { staff: me.id }, "booking cancelled", no, { reason });
    return { company: k.company_id };
  });
}

/** due → claimed → paid, and one step back to correct a mistake. */
export async function setCommission(me: Staff, no: number, step: string, v: { amount: number; date: string }): Promise<string | null> {
  const today = isoDay(new Date());
  if (step === "claim" && !(Number.isSafeInteger(v.amount) && v.amount > 0)) return "Enter the commission in rupees.";
  if (step === "paid" && (!/^20\d\d-\d\d-\d\d$/.test(v.date) || Number.isNaN(Date.parse(v.date)) || v.date > today)) return "Enter the day the money arrived.";
  return (await db()).tx(async (q) => {
    const [k] = await q.query<{ commission: Commission; price: number | null; claimed_on: string | null; rs: number | null }>("select commission, price_lakh::float8 as price, to_char(claimed_on, 'YYYY-MM-DD') as claimed_on, commission_rs::float8 as rs from bookings where lead_no = $1 and state = 'confirmed' for update", [no]);
    const changed = "This commission was already changed. Please check it again.";
    if (!k) return changed;
    if (step === "claim") {
      if (k.commission !== "due") return changed;
      if (k.price && v.amount > k.price * 100_000) return "The commission is larger than the price.";
      await q.query("update bookings set commission = 'claimed', commission_rs = $2, claimed_on = $3::date where lead_no = $1", [no, v.amount, today]);
    } else if (step === "paid") {
      if (k.commission !== "claimed") return changed;
      await q.query("update bookings set commission = 'paid', paid_on = $2::date where lead_no = $1", [no, v.date]);
    } else if (step === "undo-claimed" && k.commission === "claimed") await q.query("update bookings set commission = 'due', claimed_on = null where lead_no = $1", [no]);
    else if (step === "undo-paid" && k.commission === "paid") await q.query("update bookings set commission = 'claimed', paid_on = null where lead_no = $1", [no]);
    else return changed;
    // Only in the log: the lead's history is read by the BDM.
    await log(q, { staff: me.id }, `commission ${step}`, no, { amount: rupees(step === "claim" ? v.amount : (k.rs ?? 0)), date: step === "paid" ? v.date : undefined });
    return null;
  });
}
