/**
 * Builder coins. The balance is always the sum of coin_entries; it is never stored or typed over.
 *
 * Every movement has a `ref` (what it was for). Inside the company's lock, a payment is written only when its ref
 * stands at zero, and is taken back only when it was paid. So repeated or simultaneous requests move coins once.
 */

import { MAX_CORRECTION, MAX_RULE, RULES, coins, type BuyerAction, type Rule } from "@/lib/coins";
import type { Builder } from "./builders";
import { db, keyedHash, type Queryable } from "./pg";
import { builderOf } from "./registrations";
import type { Staff } from "./staff";

const lock = (q: Queryable, company: string) => q.query("select pg_advisory_xact_lock(hashtext($1))", [`coins:${company}`]);

interface Entry {
  company: string;
  kind: string;
  amount: number;
  ref: string;
  project?: string | null;
  note?: string;
  staff?: string;
  builder?: string;
}
/** The number of earlier entries for the same ref is part of the unique key, which backs up the lock. */
const write = (q: Queryable, e: Entry) =>
  q.query(
    `insert into coin_entries (company_id, kind, amount, ref, key, project, note, staff_id, builder_user_id)
     select $1::uuid, $2::text, $3::int, $4::text, $4 || '#' || count(*), $5::text, $6::text, $7::uuid, $8::uuid from coin_entries where ref = $4 on conflict (key) do nothing`,
    [e.company, e.kind, e.amount, e.ref, e.project ?? null, e.note ?? null, e.staff ?? null, e.builder ?? null]
  );
const sumOf = async (q: Queryable, ref: string) => (await q.query<{ n: number }>("select coalesce(sum(amount), 0)::int as n from coin_entries where ref = $1", [ref]))[0].n;
const balanceOf = async (q: Queryable, company: string) => (await q.query<{ n: number }>("select coalesce(sum(amount), 0)::int as n from coin_entries where company_id = $1", [company]))[0].n;

/* ---------- Amounts ---------- */

export type Amounts = Record<Rule, number>;
export async function amounts(q?: Queryable): Promise<Amounts> {
  const rows = await (q ?? (await db())).query<{ kind: string; amount: number }>("select kind, amount from coin_rules");
  const set = new Map(rows.map((r) => [r.kind, r.amount]));
  return Object.fromEntries((Object.keys(RULES) as Rule[]).map((k) => [k, set.get(k) ?? RULES[k].amount])) as Amounts;
}

/** From now on only: coins that already moved stay as they are. */
export async function saveAmounts(me: Staff, input: Record<string, number>): Promise<string | null> {
  const keys = Object.keys(RULES) as Rule[];
  for (const k of keys) if (!Number.isInteger(input[k]) || input[k] < 0 || input[k] > MAX_RULE) return `${RULES[k].label}: enter a whole number from 0 to ${MAX_RULE.toLocaleString("en-IN")}.`;
  await (await db()).tx(async (q) => {
    await lock(q, "rules");
    const old = await amounts(q);
    const changed = keys.filter((k) => old[k] !== input[k]);
    for (const k of changed) await q.query("insert into coin_rules (kind, amount) values ($1,$2) on conflict (kind) do update set amount = excluded.amount", [k, input[k]]);
    if (changed.length) await q.query("insert into activity_log (staff_id, action, data) values ($1,'coin amounts changed',$2::jsonb)", [me.id, JSON.stringify(Object.fromEntries(changed.map((k) => [k, { from: old[k], to: input[k] }])))]);
  });
  return null;
}

/* ---------- Earning. Call inside the transaction that saves the reason for it. ---------- */

export async function welcome(q: Queryable, company: string) {
  const amount = (await amounts(q)).signup;
  const ref = `signup:${company}`;
  await lock(q, company);
  if (amount && !(await sumOf(q, ref))) await write(q, { company, kind: "signup", amount, ref });
}

/** `buyer` is a one-way hash: of the number for a visit (the same one that leads use), of the account for a like or review. */
export async function earn(q: Queryable, kind: BuyerAction, project: string, buyer: string) {
  const c = await builderOf(q, project);
  const amount = c && (await amounts(q))[kind];
  if (!c || !amount) return;
  const ref = `${kind}:${project}:${buyer}`;
  await lock(q, c.id);
  if (!(await sumOf(q, ref))) await write(q, { company: c.id, kind, amount, ref, project });
}
/** From the company that was paid, and exactly what it was paid, whatever the property or the amounts are now. */
async function takeBack(q: Queryable, kind: BuyerAction, project: string, buyer: string) {
  const ref = `${kind}:${project}:${buyer}`;
  const [paid] = await q.query<{ company_id: string }>("select company_id from coin_entries where ref = $1 order by id desc limit 1", [ref]);
  if (!paid) return;
  await lock(q, paid.company_id);
  const n = await sumOf(q, ref);
  if (n > 0) await write(q, { company: paid.company_id, kind, amount: -n, ref, project });
}

/** The account, not its number: a buyer's number is unchecked and can change. */
const accountHash = (user: string) => keyedHash(`account:${user}`);

export async function setLike(user: string, project: string, on: boolean) {
  const buyer = await accountHash(user);
  await (await db()).tx(async (q) => {
    const [changed] = on
      ? await q.query("insert into buyer_likes (buyer, project) values ($1,$2) on conflict do nothing returning project", [buyer, project])
      : await q.query("delete from buyer_likes where buyer = $1 and project = $2 returning project", [buyer, project]);
    if (changed) await (on ? earn : takeBack)(q, "like", project, buyer);
  });
}

/** Never stops the buyer: the review itself is already saved. Posting it again pays if this failed. */
export async function reviewCoins(user: string, project: string, on: boolean) {
  try {
    const buyer = await accountHash(user);
    await (await db()).tx((q) => (on ? earn : takeBack)(q, "review", project, buyer));
  } catch (e) {
    console.error("[coins] a review was not counted", (e as Error).message);
  }
}

/* ---------- Spending ---------- */

const propertyRef = (b: Builder, slug: string) => `property:${b.company_id}:${slug}`;

async function spend(q: Queryable, b: Builder, kind: "property" | "report", slug: string, ref: string, what: string): Promise<string | null> {
  await lock(q, b.company_id);
  const cost = (await amounts(q))[kind];
  if (!cost || (await sumOf(q, ref))) return null;
  const has = await balanceOf(q, b.company_id);
  if (has < cost) return `${what} costs ${coins(cost)} and your company has ${coins(has)}. Please ask PropGuroo for more coins.`;
  await write(q, { company: b.company_id, kind, amount: -cost, ref, project: slug, builder: b.id });
  return null;
}
/** Call inside the transaction, before anything else is written. Returns an error message, or null when it is paid. */
export const payForProperty = (q: Queryable, b: Builder, slug: string) => spend(q, b, "property", slug, propertyRef(b, slug), "Adding a property");
export const payForReport = (q: Queryable, b: Builder, slug: string, report: string) => spend(q, b, "report", slug, `report:${report}`, "A property report");
/** Gives back exactly what was paid for this report, once. */
export async function returnReportCoins(q: Queryable, company: string, slug: string, report: string, staff: string) {
  const ref = `report:${report}`;
  await lock(q, company);
  const paid = -(await sumOf(q, ref));
  if (paid > 0) await write(q, { company, kind: "report", amount: paid, ref, project: slug, staff });
}
export async function reportCost(b: Builder) {
  const d = await db();
  return { cost: (await amounts(d)).report, balance: await balanceOf(d, b.company_id) };
}

/** What sending this new property costs now: 0 when it was already paid. */
export async function propertyCost(b: Builder, slug?: string) {
  const d = await db();
  const cost = (await amounts(d)).property;
  return { cost: slug && (await sumOf(d, propertyRef(b, slug))) ? 0 : cost, balance: await balanceOf(d, b.company_id) };
}

/* ---------- Reading ---------- */

export interface Movement {
  id: number;
  kind: string;
  project: string | null;
  note: string | null;
  amount: number;
  at: Date;
  by: string | null;
}
const PAGE = 50;
/** What buyers do is added up per property and day, so the list stays short and no single buyer stands out. */
async function movements(company: string, page: number): Promise<{ rows: Movement[]; more: boolean }> {
  const rows = await (await db()).query<Movement>(
    `select max(e.id)::int as id, e.kind, e.project, e.note, sum(e.amount)::int as amount, max(e.at) as at, max(coalesce(u.name, case when e.staff_id is not null then 'PropGuroo' end)) as by
     from coin_entries e left join builder_users u on u.id = e.builder_user_id where e.company_id = $1
     group by e.kind, e.project, e.note, case when e.kind in ('like','review','visit') then (e.at at time zone 'Asia/Kolkata')::date::text else e.id::text end
     having sum(e.amount) <> 0 order by max(e.id) desc limit ${PAGE + 1} offset ${(page - 1) * PAGE}`,
    [company]
  );
  return { rows: rows.slice(0, PAGE), more: rows.length > PAGE };
}

export async function builderCoins(b: Builder, page = 1) {
  const d = await db();
  const [list, balance, amount, [n]] = await Promise.all([
    movements(b.company_id, page),
    balanceOf(d, b.company_id),
    amounts(d),
    d.query<{ live: number; deals: number }>(
      `select (select count(*) from property_builders p join listings l on l.slug = p.project where p.company_id = $1 and l.approved is not null)::int as live,
         (select count(*) from registrations r join leads l on l.no = r.lead_no where r.company_id = $1 and r.status = 'accepted' and l.stage = 'Booked')::int as deals`, [b.company_id]),
  ]);
  return { ...list, balance, amount, done: n };
}

export interface CompanyCoins {
  id: string;
  name: string;
  active: boolean;
  balance: number;
  earned: number;
  spent: number;
}
/** Admin only: the callers below check. */
export async function allCoins() {
  return (await db()).query<CompanyCoins>(
    `select c.id, c.name, c.active, coalesce(sum(e.amount), 0)::int as balance,
       coalesce(sum(e.amount) filter (where e.kind not in ('property','report')), 0)::int as earned, coalesce(-sum(e.amount) filter (where e.kind in ('property','report')), 0)::int as spent
     from builder_companies c left join coin_entries e on e.company_id = c.id group by c.id order by c.active desc, c.name`
  );
}
export const companyMovements = movements;

/** `id` is made with the form, so sending the same form twice moves the coins once. */
export async function correct(me: Staff, c: { id: string; company: string; amount: number; reason: string }): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/.test(c.company) || !/^[0-9a-f-]{36}$/.test(c.id)) return "Choose a builder.";
  if (!Number.isInteger(c.amount) || !c.amount || Math.abs(c.amount) > MAX_CORRECTION) return `Enter a whole number from 1 to ${MAX_CORRECTION.toLocaleString("en-IN")}.`;
  if (c.reason.length < 5) return "Write the reason. The builder will see it.";
  return (await db()).tx(async (q) => {
    const [co] = await q.query("select 1 from builder_companies where id = $1 and active", [c.company]);
    if (!co) return "This builder is closed.";
    await lock(q, c.company);
    const ref = `manual:${c.id}`;
    if (await sumOf(q, ref)) return null;
    const has = await balanceOf(q, c.company);
    if (c.amount < 0 && has + c.amount < 0) return `This builder has only ${coins(has)}.`;
    await write(q, { company: c.company, kind: "manual", amount: c.amount, ref, note: c.reason, staff: me.id });
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'coins corrected',$2,$3::jsonb)", [me.id, c.company, JSON.stringify({ amount: c.amount, reason: c.reason, before: has })]);
    return null;
  });
}
