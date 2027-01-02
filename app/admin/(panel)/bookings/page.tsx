import Link from "next/link";
import { BookingStep, CommissionForm } from "@/components/admin/BookingForms";
import { LeadLink, Title, card } from "@/components/admin/ui";
import { exact, rupees } from "@/lib/booking";
import { leadCode } from "@/lib/crm";
import { SHOW, listBookings, type Show } from "@/lib/server/bookings";
import { requireStaff } from "@/lib/server/staff";
import { fmtDay, isoDay } from "@/lib/server/time";

const TABS: [Show | "", string][] = [["", "All"], ["waiting", "To confirm"], ["due", "To claim"], ["claimed", "Claimed"], ["paid", "Paid"], ["cancelled", "Cancelled"]];

export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("admin");
  const { show } = await searchParams;
  const on = typeof show === "string" && Object.hasOwn(SHOW, show) ? (show as Show) : undefined;
  const { rows, totals: t } = await listBookings(on);
  const today = isoDay(new Date());
  return (
    <>
      <Title sub="A booking counts when the builder confirms it. Then you claim the commission.">Bookings</Title>
      <dl className="grid grid-cols-2 gap-5 rounded-2xl bg-navy p-6 text-limewash md:grid-cols-4">
        {[[t.waiting_n, "to confirm"], [rupees(t.due_rs), "commission to claim"], [rupees(t.claimed_rs), "claimed, not paid yet"], [rupees(t.paid_rs), "commission received"]].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end"><dt className="text-sm text-limewash/75">{label}</dt><dd className="font-serif text-2xl sm:text-3xl">{n}</dd></div>
        ))}
      </dl>
      <nav aria-label="Show" className="my-5 flex flex-wrap gap-2">
        {TABS.map(([k, label]) => <Link key={k} prefetch={false} href={k ? `/admin/bookings?show=${k}` : "/admin/bookings"} aria-current={k === (on ?? "") ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold ${k === (on ?? "") ? "border-navy bg-navy text-limewash" : "border-charcoal/25 bg-white"}`}>{label}{k && ` (${t[`${k}_n`]})`}</Link>)}
      </nav>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.no} className={`${card} grid gap-5 md:grid-cols-[1.6fr_1fr]`}>
            <div>
              <h2 className="font-serif text-xl"><LeadLink no={r.no} className="hover:text-terracotta-dark">{r.buyer}</LeadLink></h2>
              <p className="text-sm text-charcoal/65">Lead {leadCode(r.no)}{r.bdm && `, with ${r.bdm}`}</p>
              <dl className="mt-3 grid gap-x-8 text-sm sm:grid-cols-2">
                {[["Property", r.property || "–"], ["Home", r.homeWords], ["Price", r.price ? exact(r.price) : "–"], ["Booked on", fmtDay(r.booked_on)], ["Builder", r.company ?? "No builder login"]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-cement-light py-2"><dt className="text-charcoal/65">{k}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}
              </dl>
              {r.credit_ended && r.state !== "cancelled" && <p className="mt-3 text-sm font-semibold text-terracotta-dark">Our credit with this builder had ended before the booking date. Check the agreement before you claim.</p>}
              {r.state === "cancelled" ? <p className="mt-3 text-sm">Cancelled: {r.cancel_reason}</p> : (r.state === "waiting" || r.commission === "due") && <div className="mt-3"><BookingStep key={`c${r.rev}`} no={r.no} rev={r.rev} step="cancel" /></div>}
            </div>
            <div className="rounded-2xl bg-sand-soft p-5">
              {r.state === "waiting" ? (
                <>
                  <p className="font-semibold">{r.problem ? "The builder says it is not right" : r.status === "disputed" ? "In dispute" : "Waiting for the builder"}</p>
                  <p className="mt-1 text-sm [overflow-wrap:anywhere]">{r.problem ? `“${r.problem}” The BDM can correct it on the lead.` : r.status === "disputed" ? "Decide the dispute first, under Builders." : r.status === "waiting" ? "They have to accept the enquiry, then confirm the booking." : "They see it under Visits and bookings."}</p>
                  {r.status !== "disputed" && <div className="mt-2"><BookingStep key={`y${r.rev}`} no={r.no} rev={r.rev} step="confirm" /></div>}
                </>
              ) : r.state === "confirmed" ? (
                <>
                  <p className="font-semibold">{{ due: "Commission to claim", claimed: "Commission claimed", paid: "Commission paid" }[r.commission]}</p>
                  {r.commission !== "due" && <p className="font-serif text-2xl">{rupees(r.commission_rs ?? 0)}</p>}
                  <p className="mb-3 mt-1 text-sm text-charcoal/70">{r.commission === "paid" ? `Received ${fmtDay(r.paid_on!)}` : r.commission === "claimed" ? `Claimed ${fmtDay(r.claimed_on!)}` : r.commission_rs ? "Worked out from the builder's terms. Change it if needed." : "No percentage is saved for this builder, so enter the amount."}</p>
                  <CommissionForm key={`${r.commission}${r.commission_rs}`} no={r.no} state={r.commission} amount={r.commission_rs} today={today} />
                </>
              ) : <p className="font-semibold">Cancelled</p>}
            </div>
          </li>
        ))}
        {!rows.length && <li className={`${card} text-sm text-charcoal/70`}>{on ? "Nothing here." : "No bookings yet. Record one on the lead, with the stage Booked."}</li>}
      </ul>
    </>
  );
}
