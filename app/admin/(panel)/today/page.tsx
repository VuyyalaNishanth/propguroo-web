import { LeadLink, Title, about, card } from "@/components/admin/ui";
import { openLeads, type LeadRow } from "@/lib/server/crm";
import { requireStaff } from "@/lib/server/staff";
import { formatPrice } from "@/lib/data";
import { salesClosing } from "@/lib/server/reports";
import { fmt, fmtMonth, isoDay, istDay } from "@/lib/server/time";

function List({ title, rows, empty }: { title: string; rows: LeadRow[]; empty: string }) {
  return (
    <section>
      <h2 className="mb-3 font-serif text-xl">{title}</h2>
      <ul className="space-y-3">
        {rows.map((l) => (
          <li key={l.no}>
            <LeadLink no={l.no} className={`${card} flex items-start justify-between gap-3 hover:ring-1 hover:ring-terracotta`}>
              <span><b>{l.name}</b><span className="block text-sm text-charcoal/70">{about(l)}</span></span>
              <span className={`shrink-0 text-xs font-semibold ${l.next_at && l.next_at < new Date() ? "text-terracotta-dark" : "text-charcoal/70"}`}>{fmt(l.next_at)}</span>
            </LeadLink>
          </li>
        ))}
        {!rows.length && <li className="text-sm text-charcoal/65">{empty}</li>}
      </ul>
    </section>
  );
}

export default async function Today() {
  const me = await requireStaff();
  const rows = await openLeads(me);
  const now = new Date();
  const month = isoDay(now).slice(0, 7);
  const [mine] = me.role === "bdm" ? await salesClosing(month, me.id) : [];
  const tomorrow = istDay(1);
  const fresh = rows.filter((l) => !l.first_call_at);
  const rest = rows.filter((l) => l.first_call_at);
  const visits = rest.filter((l) => l.stage === "Visit booked" && l.visit_at && l.visit_at >= now);
  const missed = rest.filter((l) => l.next_at && l.next_at < now);
  const due = rest.filter((l) => l.next_at && l.next_at >= now && l.next_at < tomorrow && !visits.includes(l));
  return (
    <>
      <Title sub={`${fresh.length} new, ${missed.length} missed, ${due.length} calls due, ${visits.length} visits ahead`}>Today</Title>
      {mine && (
        <section className="mb-6 rounded-2xl bg-navy p-4 text-limewash sm:p-5">
          <h2 className="mb-3 text-sm font-semibold">My sales, {fmtMonth(month)}</h2>
          <dl className="grid grid-cols-4 gap-3">
          {([["Target", mine.target_n, mine.target_v], ["Bucket", mine.bucket_n, mine.bucket_v], ["Commit", mine.commit_n, mine.commit_v], ["Closed", mine.closed_n, mine.closed_v]] as const).map(([k, n, v]) => (
            <div key={k}><dt className="text-xs text-limewash/75">{k}</dt><dd className="font-serif text-2xl">{n ?? "–"}<span className="block font-sans text-xs text-limewash/75">{v ? formatPrice(v) : ""}</span></dd></div>
          ))}
          </dl>
        </section>
      )}
      <div className="grid items-start gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6"><List title="New, call now" rows={fresh} empty="No new leads." /><List title="Missed" rows={missed} empty="Nothing missed." /></div>
        <div className="space-y-6"><List title="Due calls" rows={due} empty="No more calls due today." /><List title="Visits" rows={visits} empty="No visits booked." /></div>
      </div>
    </>
  );
}
