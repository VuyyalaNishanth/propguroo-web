import { Title, card, td, th } from "@/components/admin/ui";
import { AnswerBooking } from "@/components/builder/BookingForms";
import { VisitForm } from "@/components/builder/Forms";
import { exact, rupees } from "@/lib/booking";
import { leadCode } from "@/lib/crm";
import { bookingsOf } from "@/lib/server/bookings";
import { requireBuilder, termsOf } from "@/lib/server/builders";
import { builderVisits } from "@/lib/server/registrations";
import { fmt, fmtDay, isoDay, istDay } from "@/lib/server/time";

const clock = (d: Date) => d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

export default async function Visits() {
  const b = await requireBuilder();
  const [visits, all, terms] = await Promise.all([builderVisits(b), bookingsOf(b), termsOf(b)]);
  const asked = all.filter((k) => k.state === "waiting");
  const bookings = all.filter((k) => k.state === "confirmed");
  const open = visits.filter((v) => !v.confirmed);
  const todo = [open.length && `${open.length} ${open.length === 1 ? "visit" : "visits"}`, asked.length && `${asked.length} ${asked.length === 1 ? "booking" : "bookings"}`].filter(Boolean);
  const later = visits.filter((v) => v.confirmed && v.visit_at! >= istDay(7));
  return (
    <>
      <Title sub={todo.length ? `Waiting for your answer: ${todo.join(" and ")}` : "Nothing is waiting for your answer"}>Visits and bookings</Title>
      <ol className="grid gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }, (_, i) => istDay(i)).map((day) => {
          const key = isoDay(day);
          const on = visits.filter((v) => isoDay(v.visit_at!) === key);
          return (
            <li key={key} className={`rounded-2xl bg-white p-3 text-sm xl:min-h-36 ${on.length ? "" : "hidden sm:block"}`}>
              <p className="font-semibold">{day.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" })}</p>
              {on.length ? on.map((v) => <p key={v.no} className={`mt-2 rounded-xl p-2.5 text-xs ${v.confirmed ? "bg-sage-soft text-[#46593b]" : "bg-navy/10 text-navy"}`}><b className="block">{clock(v.visit_at!)}</b>{v.name}, {v.confirmed ? "confirmed" : "to confirm"}</p>) : <p className="mt-2 text-xs text-charcoal/65">No visits</p>}
            </li>
          );
        })}
      </ol>
      {!!later.length && <p className="mt-3 text-sm text-charcoal/70">Later: {later.map((v) => `${v.name} on ${fmt(v.visit_at)}`).join("; ")}</p>}
      {!!open.length && (
        <>
          <h2 className="mb-3 mt-7 font-serif text-xl">Confirm a visit</h2>
          <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {open.map((v) => (
              <li key={`${v.no}${+v.visit_at!}`} className={card}>
                <p className="font-semibold">{v.name}, {v.property}</p>
                <p className="text-sm text-charcoal/70">{fmt(v.visit_at)}{v.bdm && `, with ${v.bdm}`}</p>
                <VisitForm no={v.no} at={v.visit_at!.toISOString()} today={isoDay(new Date())} />
              </li>
            ))}
          </ul>
        </>
      )}
      {!!asked.length && (
        <>
          <h2 className="mb-3 mt-7 font-serif text-xl">Confirm a booking</h2>
          <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {asked.map((k) => (
              <li key={`${k.no}-${k.rev}`} className={card}>
                <p className="font-semibold">{k.buyer}, {k.property}</p>
                <p className="text-sm text-charcoal/70">Lead {leadCode(k.no)}</p>
                <dl className="mt-3 text-sm">{[["Home", k.homeWords], ["Price", k.price ? exact(k.price) : "–"], ["Booked on", fmtDay(k.booked_on)]].map(([a, v]) => <div key={a} className="flex justify-between gap-4 border-b border-cement-light py-2"><dt className="text-charcoal/65">{a}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
                {k.problem && <p className="mt-3 text-sm [overflow-wrap:anywhere]">You told us: “{k.problem}” PropGuroo is checking it.</p>}
                <AnswerBooking no={k.no} rev={k.rev} />
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 className="mb-1 mt-7 font-serif text-xl">Booked through PropGuroo</h2>
      <p className="mb-3 text-sm text-charcoal/70">{terms.pct ? `PropGuroo's commission is ${terms.pct}% of the price, as agreed. ` : ""}{terms.has_file && <a href="/builder/agreement" className="underline">Download the signed agreement</a>}</p>
      {bookings.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light">{["Buyer", "Lead ID", "Home", "Price", "Booked on", "Commission"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{bookings.map((k) => <tr key={k.no} className="border-b border-cement-light last:border-0"><td className={`${td} font-semibold`}>{k.buyer}</td><td className={td}>{leadCode(k.no)}</td><td className={td}>{k.property}, {k.homeWords}</td><td className={`${td} whitespace-nowrap`}>{k.price ? exact(k.price) : "–"}</td><td className={`${td} whitespace-nowrap`}>{fmtDay(k.booked_on)}</td><td className={`${td} whitespace-nowrap`}>{k.commission_rs ? rupees(k.commission_rs) : "–"}{k.commission === "paid" ? ", paid" : k.commission === "claimed" ? ", claimed" : ""}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-charcoal/65">No bookings yet.</p>}
    </>
  );
}
