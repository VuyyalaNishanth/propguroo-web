import { PROJECTS } from "@/lib/data";
import { db } from "./pg";
import type { Staff } from "./staff";

export const areas = () => [...new Set(PROJECTS.map((p) => p.locality))].sort();

export async function listStaff() {
  return (await db()).query<Staff & { active: boolean; open: number }>(
    `select s.id, s.name, s.email, s.role, s.areas, s.active, count(l.no) filter (where l.stage not in ('Booked','Lost'))::int as open
     from staff s left join leads l on l.staff_id = s.id group by s.id order by s.active desc, s.role, s.name`
  );
}

export async function addStaff(me: Staff, s: { name: string; email: string; role: string; areas: string[] }): Promise<string | null> {
  if (s.name.length < 2) return "Enter a name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) return "Enter a valid work email.";
  if (s.role !== "admin" && s.role !== "bdm") return "Choose a role.";
  const own = s.role === "bdm" ? s.areas.filter((a) => areas().includes(a)) : [];
  return (await db()).tx(async (q) => {
    // An existing email is updated, so an account can be reopened or its areas changed.
    if (s.email === me.email) return "You cannot change your own account here.";
    const [row] = await q.query<{ id: string }>(
      `insert into staff (name, email, role, areas) values ($1,$2,$3,$4::jsonb)
       on conflict (email) do update set name = excluded.name, role = excluded.role, areas = excluded.areas, active = true returning id`,
      [s.name, s.email, s.role, JSON.stringify(own)]
    );
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'account saved',$2,$3::jsonb)", [me.id, row.id, JSON.stringify({ role: s.role, areas: own })]);
    return null;
  });
}

/** Closes a login and moves its open leads to someone else in the same step. */
export async function closeStaff(me: Staff, id: string, to: string): Promise<string | null> {
  const uuid = /^[0-9a-f-]{36}$/;
  if (!uuid.test(id)) return "Unknown account.";
  if (id === me.id) return "You cannot close your own account.";
  return (await db()).tx(async (q) => {
    const open = await q.query<{ no: number }>("select no::int as no from leads where staff_id = $1 and stage not in ('Booked','Lost') for update", [id]);
    if (open.length) {
      const [next] = uuid.test(to) && to !== id ? await q.query<{ name: string }>("select name from staff where id = $1 and active", [to]) : [];
      if (!next) return `Choose who takes over the ${open.length} open lead${open.length > 1 ? "s" : ""}.`;
      const nos = JSON.stringify(open.map((l) => l.no));
      await q.query("update leads set staff_id = $1 where no in (select value::bigint from jsonb_array_elements_text($2::jsonb))", [to, nos]);
      await q.query("insert into lead_events (lead_no, staff_id, type, data) select value::bigint, $1, 'assigned', $2::jsonb from jsonb_array_elements_text($3::jsonb)", [me.id, JSON.stringify({ to: next.name }), nos]);
    }
    await q.query("update staff set active = false where id = $1", [id]);
    await q.query("delete from staff_sessions where staff_id = $1", [id]);
    await q.query("insert into activity_log (staff_id, action, record, data) values ($1,'account closed',$2,$3::jsonb)", [me.id, id, JSON.stringify({ moved: open.length })]);
    return null;
  });
}

export async function exportHistory() {
  return (await db()).query<{ id: number; name: string; email: string; at: Date; record: string; data: { from: string; to: string; rows: number } }>(
    "select a.id::int as id, s.name, s.email, a.at, a.record, a.data from activity_log a join staff s on s.id = a.staff_id where a.action = 'export' order by a.at desc limit 100"
  );
}
