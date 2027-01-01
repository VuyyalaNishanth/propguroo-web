import TeamForms, { CloseAccount } from "@/components/admin/TeamForms";
import { Title, card } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { areas, listStaff } from "@/lib/server/team";

export default async function Team() {
  const me = await requireStaff("admin");
  const staff = await listStaff();
  const active = staff.filter((s) => s.active);
  return (
    <>
      <Title sub="A new lead goes to the BDM who covers its area and has the fewest open leads">Team</Title>
      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <ul className="space-y-3">
          {staff.map((s) => (
            <li key={s.id} className={`${card} ${s.active ? "" : "opacity-65"}`}>
              <p className="font-semibold">{s.name}</p>
              <p className="text-sm text-charcoal/70 [overflow-wrap:anywhere]">{s.email}</p>
              <p className="mt-1 text-sm text-charcoal/70">{s.active ? `${s.role === "admin" ? "Admin" : `BDM, ${s.areas.join(", ") || "no areas"}`}. ${s.open} open leads` : "Login closed"}</p>
              {s.active && s.id !== me.id && <CloseAccount id={s.id} open={s.open} others={active.filter((o) => o.id !== s.id).map(({ id, name }) => ({ id, name }))} />}
            </li>
          ))}
        </ul>
        <TeamForms areas={areas()} />
      </div>
    </>
  );
}
