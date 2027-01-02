import Link from "next/link";
import { Title, button, card } from "@/components/admin/ui";
import { RecordBooking } from "@/components/builder/BookingForms";
import { AnswerForms } from "@/components/builder/Forms";
import { STAGES, leadCode } from "@/lib/crm";
import { formatPrice } from "@/lib/data";
import { bookingsOf } from "@/lib/server/bookings";
import { requireBuilder } from "@/lib/server/builders";
import { listEnquiries, openEnquiry, type Enquiry } from "@/lib/server/registrations";
import { fmt, isoDay } from "@/lib/server/time";

function Tag({ e }: { e: Enquiry }) {
  const [label, tone] =
    e.status === "waiting" ? ["Accept or dispute", "bg-terracotta/15 text-terracotta-dark"]
    : e.status === "disputed" ? ["In dispute", "bg-navy/10 text-navy"]
    : e.status === "closed" ? ["Closed, your buyer", "bg-cement-light text-charcoal/70"]
    : [e.stage, e.stage.startsWith("Visit") || e.stage === "Booked" ? "bg-sage-soft text-[#46593b]" : "bg-sand-soft text-mud"];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}
function left(due: Date) {
  const min = Math.floor((+due - Date.now()) / 60_000);
  return min <= 0 ? "Answer is late" : min < 60 ? `${min} min left` : `${Math.floor(min / 60)} h ${min % 60} min left`;
}

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const b = await requireBuilder();
  const { open } = await searchParams;
  const list = await listEnquiries(b);
  const waiting = list.filter((e) => e.status === "waiting");
  const no = typeof open === "string" && /^\d{1,9}$/.test(open) ? Number(open) : (waiting[0] ?? list[0])?.no;
  const found = no ? await openEnquiry(b, no) : null;
  const e = found?.e;
  const booking = found?.phone ? (await bookingsOf(b)).find((k) => k.no === no) : undefined;
  return (
    <>
      <Title sub={waiting.length ? `${waiting.length} ${waiting.length === 1 ? "is" : "are"} waiting for your answer` : "Nothing is waiting for your answer"}>Enquiries</Title>
      {!list.length ? <p className={`${card} text-sm text-charcoal/70`}>No enquiries yet. They appear here as soon as a buyer agrees to share their details with you.</p> : (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <section className="order-last md:order-first">
            <h2 className="mb-3 font-serif text-xl md:hidden">All enquiries</h2>
            <ul className="space-y-3">
              {list.map((x) => (
                <li key={x.no}>
                  <Link href={`/builder?open=${x.no}`} prefetch={false} aria-current={x.no === no ? "true" : undefined} className={`block rounded-2xl border p-4 ${x.no === no ? "border-terracotta bg-white" : "border-charcoal/10 hover:bg-white"}`}>
                    <span className="flex justify-between gap-3"><b>{x.name}</b><span className="shrink-0 text-xs text-charcoal/65">{fmt(x.sent_at)}</span></span>
                    <span className="mb-2 mt-1 block text-sm text-charcoal/70">{[x.property, x.unit].filter(Boolean).join(", ")}</span>
                    <Tag e={x} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {e ? (
            <section className={card}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="font-serif text-2xl">{e.name}</h2><p className="text-sm text-charcoal/65">Lead {leadCode(e.no)}, received {fmt(e.sent_at)}</p></div>
                {e.status === "waiting" ? <span className="rounded-full bg-terracotta/15 px-2.5 py-1 text-xs font-semibold text-terracotta-dark">{left(e.due_at)}</span> : <Tag e={e} />}
              </div>
              <div className="mt-4 rounded-2xl bg-sand-soft p-5">
                {found.phone ? (
                  <>
                    <p className="text-xl font-semibold tabular">{found.phone.slice(0, 5)} {found.phone.slice(5)}</p>
                    <p className="mt-1 text-sm">PropGuroo is recorded as the source of this buyer{e.credit_until ? ` until ${fmt(e.credit_until)}` : ""}. {e.bdm ? `${e.bdm} from PropGuroo` : "PropGuroo"} is in touch with the buyer.</p>
                    <a href={`tel:+91${found.phone}`} className={`${button} mt-4 bg-terracotta-dark text-white`}>Call</a>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-semibold tracking-widest" aria-label="Number hidden">••••• •••••</p>
                    {e.status === "disputed" ? <p className="mt-2 text-sm">You told us this was already your buyer. PropGuroo is checking your proof. The number stays hidden until we decide.</p>
                      : e.status === "closed" ? <p className="mt-2 text-sm">We agreed this was already your buyer.</p>
                      : <AnswerForms key={e.no} no={e.no} opened={e.status === "accepted"} canDispute={e.status === "waiting" && e.due_at > new Date()} enquired={fmt(e.sent_at)} today={isoDay(new Date())} />}
                  </>
                )}
                {e.ruling && <p className="mt-3 text-sm"><b>PropGuroo&apos;s decision:</b> {e.ruling}</p>}
              </div>
              <dl className="mt-5 grid gap-x-8 text-sm sm:grid-cols-2">
                {[["Property", e.property], ["Unit", e.unit ?? "Not chosen"], ["Price", e.price ? formatPrice(e.price) : "–"], ["Came from", e.source], ["PropGuroo advisor", e.bdm ?? "Being assigned"]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-cement-light py-2"><dt className="text-charcoal/65">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
              </dl>
              {e.status !== "closed" && (
                <>
                  <h3 className="mb-3 mt-6 font-serif text-lg">Progress, updated by PropGuroo</h3>
                  <ol className="flex flex-wrap gap-2">
                    {[...STAGES.filter((s) => s !== "Lost"), ...(e.stage === "Closed" ? ["Closed"] : [])].map((s) => <li key={s} aria-current={s === e.stage ? "step" : undefined} className={`rounded-full px-3 py-1 text-xs font-semibold ${s === e.stage ? "bg-navy text-limewash" : "bg-sand-soft text-mud"}`}>{s}</li>)}
                  </ol>
                </>
              )}
              {booking ? <p className="mt-5 text-sm">{booking.state === "confirmed" ? `Booked: ${booking.homeWords}.` : "PropGuroo recorded a booking."} <Link href="/builder/visits" className="font-semibold underline">{booking.state === "confirmed" ? "See bookings" : "Check and confirm it"}</Link></p>
                : found.phone && <RecordBooking key={e.no} no={e.no} today={isoDay(new Date())} start={{ units: e.units, unit: e.unit_slug, home: "", price: "", date: isoDay(new Date()) }} />}
            </section>
          ) : <p className={`${card} text-sm text-charcoal/70`}>This enquiry was not found.</p>}
        </div>
      )}
    </>
  );
}
