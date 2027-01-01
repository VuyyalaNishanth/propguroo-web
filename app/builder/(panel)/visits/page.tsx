import { Title, card, td, th } from "@/components/admin/ui";
import { VisitForm } from "@/components/builder/Forms";
import { leadCode } from "@/lib/crm";
import { formatPrice } from "@/lib/data";
import { requireBuilder } from "@/lib/server/builders";
import { builderBookings, builderVisits } from "@/lib/server/registrations";
import { fmt, isoDay, istDay } from "@/lib/server/time";

const clock = (d: Date) => d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

export default async function Visits() {
  const b = await requireBuilder();
  const [visits, bookings] = await Promise.all([builderVisits(b), builderBookings(b)]);
  const open = visits.filter((v) => !v.confirmed);
  const later = visits.filter((v) => v.confirmed && v.visit_at! >= istDay(7));
  return (
    <>
      <Title sub={open.length ? `${open.length} ${open.length === 1 ? "visit needs" : "visits need"} your answer` : "No visit needs your answer"}>Visits and bookings</Title>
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
      <h2 className="mb-3 mt-7 font-serif text-xl">Booked through PropGuroo</h2>
      {bookings.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light">{["Buyer", "Lead ID", "Home", "Price", "Booked"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{bookings.map((k) => <tr key={k.no} className="border-b border-cement-light last:border-0"><td className={`${td} font-semibold`}>{k.name}</td><td className={td}>{leadCode(k.no)}</td><td className={td}>{[k.property, k.unit].filter(Boolean).join(", ")}</td><td className={`${td} whitespace-nowrap`}>{k.deal_lakh ? formatPrice(k.deal_lakh) : "–"}</td><td className={`${td} whitespace-nowrap`}>{fmt(k.booked_at)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-charcoal/65">No bookings yet.</p>}
    </>
  );
}
