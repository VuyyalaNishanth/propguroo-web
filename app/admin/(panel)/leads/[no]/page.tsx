import Link from "next/link";
import { notFound } from "next/navigation";
import CallForm from "@/components/admin/CallForm";
import { ShareForm } from "@/components/admin/BuilderForms";
import ForecastForm from "@/components/admin/ForecastForm";
import { Pill, Title, about, button, card, input, outline } from "@/components/admin/ui";
import { KIND, isClosed, leadCode } from "@/lib/crm";
import { bookingOf } from "@/lib/server/bookings";
import { openLead, type LeadEvent } from "@/lib/server/crm";
import { companyOf, registrationOf } from "@/lib/server/registrations";
import { requireStaff } from "@/lib/server/staff";
import { listStaff } from "@/lib/server/team";
import { exact } from "@/lib/booking";
import { formatPrice, knownProject } from "@/lib/data";
import { fmt, fmtDay, fmtMonth, isoDay } from "@/lib/server/time";
import { assignAction } from "../../../actions";

function line(e: LeadEvent): [string, string] {
  const d = e.data;
  if (e.type === "call") return [`Call: ${d.result}${d.from !== d.to ? `. ${d.from} → ${d.to}` : ""}`, [d.lostReason, d.note, d.next && `Next: ${fmt(d.next)}`].filter(Boolean).join(". ")];
  if (e.type === "forecast") return [d.forecast === "none" ? "Forecast removed" : `Forecast: ${d.forecast === "commit" ? "committed" : "likely to close"}`, d.month ? `${fmtMonth(d.month)}, ${formatPrice(Number(d.deal))}` : ""];
  if (e.type === "builder" || e.type === "booking") return [d.what ?? "", d.note ?? ""];
  if (e.type === "assigned") return [`Assigned to ${d.to}`, ""];
  const extra = [d.message, d.when && `Preferred visit: ${fmt(d.when)}`, d.campaign && `Campaign: ${d.campaign}`, d.cp && `Partner: ${d.cp}`].filter(Boolean).join(". ");
  return [`${e.type === "repeat" ? "Enquired again" : "Lead received"} from ${d.source}`, extra];
}

export default async function LeadPage({ params }: { params: Promise<{ no: string }> }) {
  const me = await requireStaff();
  const { no } = await params;
  const found = /^\d{1,9}$/.test(no) ? await openLead(me, Number(no)) : null;
  if (!found) notFound();
  const { lead: l, phone, events } = found;
  const [reg, company, booking] = await Promise.all([registrationOf(l.no), companyOf(l.project), bookingOf(l.no)]);
  const units = (l.project && knownProject(l.project)?.units.map((u) => ({ slug: u.slug, label: u.label }))) || [];
  const today = isoDay(new Date());
  const staff = me.role === "admin" ? (await listStaff()).filter((s) => s.active) : [];
  const facts = [
    ["Asked about", about(l)], ["Enquiry", KIND[l.kind] ?? l.kind], ["Source", l.source], ["Received", fmt(l.created_at)],
    ["Preferred visit", fmt(l.visit_at)], ["BDM", l.bdm ?? "Not assigned"], ["Consent", l.consent], ["Price", l.deal_lakh ? formatPrice(l.deal_lakh) : null], ["Lost reason", l.lost_reason],
  ].filter(([, v]) => v);
  return (
    <>
      <Title sub="Everything you need before the call">Buyer card</Title>
      <div className="grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-serif text-2xl">{l.name}</h2><p className="text-sm text-charcoal/65">{leadCode(l.no)}</p></div>
              <Pill>{l.stage}</Pill>
            </div>
            <p className="mt-3 text-xl font-semibold tabular">{phone.slice(0, 5)} {phone.slice(5)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <a href={`tel:+91${phone}`} className={`${button} bg-terracotta-dark text-white`}>Call</a>
              <a href={`https://wa.me/91${phone}`} target="_blank" rel="noopener noreferrer" className={`${button} bg-navy text-limewash`}>WhatsApp</a>
            </div>
            {l.next_at && <p className="mt-4 text-sm font-semibold text-terracotta-dark">{l.next_at < new Date() ? "Was due" : "Next"}: {fmt(l.next_at)}</p>}
            <dl className="mt-4 divide-y divide-cement-light text-sm">
              {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-2"><dt className="shrink-0 text-charcoal/65">{k}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}
            </dl>
          </section>
          {booking && (
            <section className={card}>
              <h2 className="font-serif text-xl">Booking</h2>
              <p className="mt-1 text-sm font-semibold">{booking.state === "confirmed" ? "Confirmed" : booking.state === "cancelled" ? "Cancelled" : booking.problem ? `${booking.company} says it is not right` : `Waiting for ${booking.company ?? "an admin"} to confirm`}</p>
              <p className="mt-1 text-sm text-charcoal/70 [overflow-wrap:anywhere]">{[booking.property, booking.homeWords].filter(Boolean).join(", ")}. {booking.price && `${exact(booking.price)}, `}booked {fmtDay(booking.booked_on)}.</p>
              {(booking.problem || booking.cancel_reason) && <p className="mt-1 text-sm [overflow-wrap:anywhere]">“{booking.problem ?? booking.cancel_reason}”{booking.problem && " To correct it, choose the stage Booked and save again."}</p>}
              {me.role === "admin" && <Link prefetch={false} href="/admin/bookings" className="mt-2 inline-block py-1 text-sm font-semibold underline">Open bookings</Link>}
            </section>
          )}
          {reg ? (
            <section className={card}>
              <h2 className="font-serif text-xl">Builder: {reg.company}</h2>
              <p className="mt-1 text-sm font-semibold">{{ waiting: "Waiting for an answer", accepted: reg.by_silence ? "Accepted, no answer in time" : "Accepted", disputed: "In dispute, admin decides", closed: "Closed, already the builder's buyer" }[reg.status]}</p>
              <p className="mt-1 text-sm text-charcoal/70">{reg.status === "waiting" ? `Shared ${fmt(reg.sent_at)}, answer due ${fmt(reg.due_at)}` : reg.status === "accepted" ? `Our credit lasts until ${fmt(reg.credit_until)}` : reg.status === "closed" ? "Offer homes from other builders." : "Keep working with the buyer as usual."}</p>
              {reg.ruling && <p className="mt-1 text-sm text-charcoal/70">Reason: {reg.ruling}</p>}
            </section>
          ) : company && !isClosed(l.stage) && <ShareForm no={l.no} builder={company.name} />}
          {me.role === "admin" && (
            <form action={assignAction} className={`${card} flex flex-wrap items-end gap-3`}>
              <input type="hidden" name="no" value={l.no} />
              <label className="min-w-48 flex-1 text-sm font-medium">Assign to<select key={l.staff_id} name="staff" required defaultValue={l.staff_id ?? ""} className={`${input} mt-1`}><option value="" disabled>Choose</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <button className={outline}>Save</button>
            </form>
          )}
        </div>
        <div className="space-y-5">
          <CallForm key={`${l.stage === "Booked"}${booking?.rev}${booking?.state}`} no={l.no} stage={l.stage} today={today} closed={isClosed(l.stage)} property={!!l.project} builder={reg?.status === "closed" ? undefined : reg?.company}
            booking={{ units, unit: booking?.unit ?? (units.some((u) => u.slug === l.unit) ? l.unit! : ""), home: booking?.home ?? "", price: String(booking?.price ?? l.deal_lakh ?? ""), date: booking?.booked_on ?? today }} />
          {!isClosed(l.stage) && <ForecastForm key={`${l.forecast}${l.forecast_month}${l.deal_lakh}`} no={l.no} forecast={l.forecast ?? ""} month={l.forecast_month ?? isoDay(new Date()).slice(0, 7)} min={isoDay(new Date()).slice(0, 7)} deal={l.deal_lakh} />}
        </div>
        <section className="md:col-span-2">
          <h2 className="mb-3 font-serif text-xl">History</h2>
          <ol className={`${card} space-y-4 text-sm`}>
            {events.map((e) => {
              const [head, more] = line(e);
              return <li key={e.id} className="grid gap-1 sm:grid-cols-[9rem_1fr]"><span className="text-charcoal/65">{fmt(e.at)}</span><span className="[overflow-wrap:anywhere]"><b>{head}</b>{e.by && <span className="text-charcoal/65"> by {e.by}</span>}{more && <span className="block text-charcoal/75">{more}</span>}</span></li>;
            })}
          </ol>
        </section>
      </div>
    </>
  );
}
