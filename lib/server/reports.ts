/** Report numbers. Admin only, except a BDM's own month: callers check the role. */

import { knownProject } from "@/lib/data";
import { RESULTS } from "@/lib/crm";
import { db } from "./pg";
import type { Staff } from "./staff";
import type { Range } from "./time";

/** Connected = the buyer answered a call. Converted = the buyer booked. Both count leads RECEIVED in the dates. */
const CONNECTED = "exists (select 1 from lead_events e where e.lead_no = l.no and e.type = 'call' and e.data->>'result' = 'Answered')";
const CONVERTED = "l.stage = 'Booked'";

export interface Slice {
  key: string;
  label: string;
  n: number;
  /** position in the chart palette; null = gray */
  color: number | null;
}
export interface PropertyLine {
  property: string;
  n: number;
}
export type Pie = "calls" | "bdms" | "builders";
export const PIES: Record<Pie, { title: string; unit: string }> = {
  calls: { title: "Calls", unit: "calls" },
  bdms: { title: "BDMs", unit: "leads" },
  builders: { title: "Builders", unit: "leads" },
};

const NONE = "none";
const OTHER = "other";
const propertyName = (slug: string | null) => (slug ? (knownProject(slug)?.name ?? slug) : "No property yet");

interface Count {
  key: string;
  label: string;
  project: string | null;
  n: number;
}

/** At most six slices. Order and colour follow the item's own name, not its size, so a change of dates moves colours as little as possible. */
function toPie(rows: Count[]) {
  const sum = new Map<string, Slice>();
  for (const r of rows) {
    const s = sum.get(r.key);
    if (s) s.n += r.n;
    else sum.set(r.key, { key: r.key, label: r.label, n: r.n, color: null });
  }
  const none = sum.get(NONE);
  const named = [...sum.values()].filter((s) => s.key !== NONE);
  const room = 5; // coloured slices; the sixth is gray
  const fold = named.length > room;
  const keep = [...named].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, fold && none ? room - 1 : room);
  const kept = new Set(keep.map((s) => s.key));
  const slices = named.filter((s) => kept.has(s.key)).sort((a, b) => a.label.localeCompare(b.label)).map((s, i) => ({ ...s, color: i }));
  const rest = named.filter((s) => !kept.has(s.key));
  if (rest.length) slices.push({ key: OTHER, label: `Other (${rest.length})`, n: rest.reduce((t, s) => t + s.n, 0), color: null as unknown as number });
  if (none) slices.push(none as Slice & { color: number });
  const lines = (key: string): PropertyLine[] => {
    const by = new Map<string, number>();
    for (const r of rows) {
      if (key === OTHER ? r.key === NONE || kept.has(r.key) : r.key !== key) continue;
      const p = propertyName(r.project);
      by.set(p, (by.get(p) ?? 0) + r.n);
    }
    return [...by].map(([property, n]) => ({ property, n })).sort((a, b) => b.n - a.n || a.property.localeCompare(b.property));
  };
  return { slices: slices as Slice[], total: rows.reduce((t, r) => t + r.n, 0), lines };
}

export async function masterReport(r: Range) {
  const d = await db();
  const [calls, leads] = await Promise.all([
    d.query<{ result: string; project: string | null; n: number }>(
      `select e.data->>'result' as result, l.project, count(*)::int as n from lead_events e join leads l on l.no = e.lead_no
       where e.type = 'call' and e.at >= $1 and e.at < $2 group by 1, 2`, [r.start, r.end]),
    d.query<{ bdm_id: string | null; bdm: string | null; project: string | null; n: number; connected: number; converted: number }>(
      `select l.staff_id as bdm_id, s.name as bdm, l.project, count(*)::int as n, count(*) filter (where ${CONNECTED})::int as connected, count(*) filter (where ${CONVERTED})::int as converted
       from leads l left join staff s on s.id = l.staff_id where l.created_at >= $1 and l.created_at < $2 group by 1, 2, 3`, [r.start, r.end]),
  ]);
  const callPie = toPie(calls.map((c) => ({ key: c.result, label: c.result, project: c.project, n: c.n })));
  // four fixed results: each always keeps its own colour
  callPie.slices = callPie.slices.map((s) => ({ ...s, color: (RESULTS as readonly string[]).indexOf(s.key) })).sort((a, b) => a.color - b.color);
  const properties = new Map<string, { property: string; builder: string; leads: number; connected: number; converted: number }>();
  for (const l of leads) {
    const key = l.project ?? "";
    const p = properties.get(key) ?? { property: propertyName(l.project), builder: (l.project && knownProject(l.project)?.builder) || "", leads: 0, connected: 0, converted: 0 };
    p.leads += l.n;
    p.connected += l.connected;
    p.converted += l.converted;
    properties.set(key, p);
  }
  return {
    pies: {
      calls: callPie,
      bdms: toPie(leads.map((l) => ({ key: l.bdm_id ?? NONE, label: l.bdm ?? "No BDM", project: l.project, n: l.n }))),
      builders: toPie(leads.map((l) => {
        const b = l.project ? knownProject(l.project)?.builder : undefined;
        return { key: b ?? NONE, label: b ?? "No property yet", project: l.project, n: l.n };
      })),
    } satisfies Record<Pie, ReturnType<typeof toPie>>,
    properties: [...properties.values()].sort((a, b) => b.leads - a.leads || a.property.localeCompare(b.property)),
  };
}

export interface MarketingRow {
  name: string;
  leads: number;
  connected: number;
  converted: number;
}
export async function marketingReport(r: Range) {
  const d = await db();
  const sums = `count(*)::int as leads, count(*) filter (where ${CONNECTED})::int as connected, count(*) filter (where ${CONVERTED})::int as converted`;
  const where = "l.created_at >= $1 and l.created_at < $2";
  const [sources, campaigns] = await Promise.all([
    d.query<MarketingRow>(`select l.source as name, ${sums} from leads l where ${where} group by 1 order by 2 desc, 1`, [r.start, r.end]),
    d.query<MarketingRow>(`select l.attribution->'utm'->>'utm_campaign' as name, ${sums} from leads l where ${where} and l.attribution->'utm'->>'utm_campaign' <> '' group by 1 order by 2 desc, 1 limit 50`, [r.start, r.end]),
  ]);
  const total = sources.reduce((t, s) => ({ name: "Total", leads: t.leads + s.leads, connected: t.connected + s.connected, converted: t.converted + s.converted }), { name: "Total", leads: 0, connected: 0, converted: 0 });
  return { sources, campaigns, total };
}

/* ---------- Sales closing, one calendar month at a time because a target belongs to a month ---------- */

const MONTH = /^20\d\d-(0[1-9]|1[0-2])$/;
export const cleanMonth = (v: unknown, fallback: string) => (typeof v === "string" && MONTH.test(v) ? v : fallback);

export interface SalesRow {
  id: string;
  name: string;
  active: boolean;
  target_n: number | null;
  target_v: number | null;
  bucket_n: number;
  bucket_v: number;
  commit_n: number;
  commit_v: number;
  closed_n: number;
  closed_v: number;
}
export async function salesClosing(month: string, staffId?: string) {
  const f = (w: string) => `count(l.no) filter (where ${w})::int`;
  const v = (w: string) => `coalesce(sum(l.deal_lakh) filter (where ${w}), 0)::float8`;
  const open = (k: string) => `l.forecast = '${k}' and l.forecast_month = $1::date and l.stage not in ('Booked','Lost')`;
  const closed = "l.stage = 'Booked' and l.booked_at >= $1::date::timestamp at time zone 'Asia/Kolkata' and l.booked_at < ($1::date + interval '1 month') at time zone 'Asia/Kolkata'";
  return (await db()).query<SalesRow>(
    `select * from (
       select s.id, s.name, s.active, t.bookings as target_n, t.value_lakh::float8 as target_v,
         ${f(open("bucket"))} as bucket_n, ${v(open("bucket"))} as bucket_v, ${f(open("commit"))} as commit_n, ${v(open("commit"))} as commit_v,
         ${f(closed)} as closed_n, ${v(closed)} as closed_v
       from staff s left join targets t on t.staff_id = s.id and t.month = $1::date left join leads l on l.staff_id = s.id
       where s.role = 'bdm' and ($2::uuid is null or s.id = $2::uuid) group by s.id, t.bookings, t.value_lakh) x
     where active or closed_n > 0 or target_n is not null order by name`,
    [`${month}-01`, staffId ?? null]
  );
}

export async function setTarget(me: Staff, t: { staff: string; month: string; bookings: number; value: number | null }): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/.test(t.staff)) return "Choose a BDM.";
  if (!MONTH.test(t.month)) return "Choose a month.";
  if (!Number.isInteger(t.bookings) || t.bookings < 0 || t.bookings > 1000) return "Enter the number of bookings.";
  if (!t.value) return "Enter the target value in lakh.";
  return (await db()).tx(async (q) => {
    const [s] = await q.query("select 1 from staff where id = $1 and role = 'bdm' and active", [t.staff]);
    if (!s) return "Choose a BDM.";
    await q.query(
      `insert into targets (staff_id, month, bookings, value_lakh) values ($1,$2::date,$3,$4)
       on conflict (staff_id, month) do update set bookings = excluded.bookings, value_lakh = excluded.value_lakh`, [t.staff, `${t.month}-01`, t.bookings, t.value]);
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'target set',$2,$3::jsonb)", [me.id, t.staff, JSON.stringify({ month: t.month, bookings: t.bookings, value: t.value })]);
    return null;
  });
}

export async function logExport(me: Staff, record: string, data: { from: string; to: string; rows: number }) {
  await (await db()).query("insert into activity_log (staff_id, action, record, data) values ($1,'export',$2,$3::jsonb)", [me.id, record, JSON.stringify(data)]);
}
