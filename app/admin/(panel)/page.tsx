import Link from "next/link";
import { Title, card, td, th } from "@/components/admin/ui";
import { countWaitingBookings } from "@/lib/server/bookings";
import { dashboard } from "@/lib/server/crm";
import { countReports } from "@/lib/server/growth";
import { countWaiting } from "@/lib/server/listings";
import { countDisputes } from "@/lib/server/registrations";
import { requireStaff } from "@/lib/server/staff";

export default async function Dashboard() {
  await requireStaff("admin");
  const [d, disputes, reviews, reports, bookings] = await Promise.all([dashboard(), countDisputes(), countWaiting(), countReports(), countWaitingBookings()]);
  const max = Math.max(1, ...d.sources.map((s) => s.n));
  const todo = [
    [d.missed, d.missed === 1 ? "first call missed" : "first calls missed", "missed"],
    [d.unassigned, d.unassigned === 1 ? "lead without a BDM" : "leads without a BDM", "unassigned"],
    [d.overdue, d.overdue === 1 ? "follow-up overdue" : "follow-ups overdue", "overdue"],
  ].filter(([n]) => n) as [number, string, string][];
  return (
    <>
      <Title sub="Bangalore, all projects">{new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" })}</Title>
      <dl className="grid grid-cols-2 gap-5 rounded-2xl bg-navy p-6 text-limewash md:grid-cols-4">
        {[[d.today, "leads today"], [d.overdue, "follow-ups overdue"], [d.visits, "visits in the next 7 days"], [d.booked, "bookings this month"]].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end"><dt className="text-sm text-limewash/75">{label}</dt><dd className="font-serif text-4xl">{n}</dd></div>
        ))}
      </dl>
      <div className="mt-5 grid items-start gap-5 md:grid-cols-[1.6fr_1fr]">
        <section className={card}>
          <h2 className="font-serif text-xl">Needs you now</h2>
          {todo.length || disputes || reviews || reports || bookings ? (
            <ul className="mt-2 divide-y divide-cement-light">
              {reviews > 0 && <li><Link prefetch={false} href="/admin/reviews" className="flex justify-between py-3.5 text-sm font-semibold hover:text-terracotta-dark">{reviews} {reviews === 1 ? "property" : "properties"} to review<span aria-hidden>›</span></Link></li>}
              {reports > 0 && <li><Link prefetch={false} href="/admin/property-reports" className="flex justify-between py-3.5 text-sm font-semibold hover:text-terracotta-dark">{reports} property {reports === 1 ? "report" : "reports"} to finish<span aria-hidden>›</span></Link></li>}
              {bookings > 0 && <li><Link prefetch={false} href="/admin/bookings?show=waiting" className="flex justify-between py-3.5 text-sm font-semibold hover:text-terracotta-dark">{bookings} {bookings === 1 ? "booking" : "bookings"} to confirm<span aria-hidden>›</span></Link></li>}
              {disputes > 0 && <li><Link prefetch={false} href="/admin/builders" className="flex justify-between py-3.5 text-sm font-semibold hover:text-terracotta-dark">{disputes} {disputes === 1 ? "dispute" : "disputes"} to decide<span aria-hidden>›</span></Link></li>}
              {todo.map(([n, label, view]) => (
                <li key={view}><Link prefetch={false} href={`/admin/leads?view=${view}`} className="flex justify-between py-3.5 text-sm font-semibold hover:text-terracotta-dark">{n} {label}<span aria-hidden>›</span></Link></li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-charcoal/65">Nothing is waiting.</p>}
        </section>
        <section className={card}>
          <h2 className="font-serif text-xl">Leads today, by source</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {d.sources.map((s) => (
              <li key={s.source} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3">
                <span className="truncate">{s.source}</span>
                <span className="h-3 overflow-hidden rounded-full bg-limewash"><span className="block h-full rounded-full bg-navy" style={{ width: `${(s.n / max) * 100}%` }} /></span>
                <b className="text-right tabular">{s.n}</b>
              </li>
            ))}
            {!d.sources.length && <li className="text-charcoal/65">No leads yet today.</li>}
          </ul>
        </section>
      </div>
      <h2 className="mb-3 mt-7 font-serif text-xl">Team</h2>
      {d.team.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light"><th className={th}>BDM</th><th className={th}>Open leads</th><th className={th}>Overdue</th><th className={th}>Booked, total</th></tr></thead>
            <tbody>
              {d.team.map((t) => (
                <tr key={t.id} className="border-b border-cement-light last:border-0">
                  <td className={td}><Link prefetch={false} href={`/admin/leads?bdm=${t.id}`} className="font-semibold hover:text-terracotta-dark">{t.name}</Link></td><td className={td}>{t.open}</td><td className={td}>{t.overdue}</td><td className={td}>{t.booked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-charcoal/65">No BDMs yet. <Link href="/admin/team" className="underline">Add the first one</Link>.</p>}
    </>
  );
}
