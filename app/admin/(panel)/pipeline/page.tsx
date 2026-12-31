import Link from "next/link";
import { LeadLink, Title, about } from "@/components/admin/ui";
import { pipeline } from "@/lib/server/crm";
import { requireStaff } from "@/lib/server/staff";

export default async function Pipeline() {
  const me = await requireStaff();
  const cols = await pipeline(me);
  return (
    <>
      <Title sub="Open a card to record a call and move its stage">Pipeline</Title>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {cols.map((c) => (
          <section key={c.stage} className={`w-44 shrink-0 rounded-2xl p-2.5 ${c.stage === "Booked" ? "bg-sage-soft" : c.stage === "Lost" ? "bg-cement-light" : "bg-sand-soft"}`}>
            <h2 className="mb-2 flex justify-between px-1 text-sm font-semibold">{c.stage}<span>{c.n}</span></h2>
            <ul className="space-y-2">
              {c.rows.map((l) => <li key={l.no}><LeadLink no={l.no} className="block rounded-xl bg-white p-3 text-sm"><b>{l.name}</b><span className="block text-xs text-charcoal/70">{c.stage === "Lost" ? l.lost_reason : about(l)}</span></LeadLink></li>)}
            </ul>
            {c.n > c.rows.length && <Link prefetch={false} href={`/admin/leads?stage=${encodeURIComponent(c.stage)}`} className="mt-2 block px-1 py-2 text-xs underline">See all {c.n}</Link>}
          </section>
        ))}
      </div>
    </>
  );
}
