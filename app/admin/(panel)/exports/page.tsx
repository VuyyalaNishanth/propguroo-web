import { Title, card, input, primary, td, th } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { exportHistory } from "@/lib/server/team";
import { fmt, isoDay, istMonth } from "@/lib/server/time";

export default async function Exports() {
  await requireStaff("admin");
  const rows = await exportHistory();
  return (
    <>
      <Title sub="Only admins can export. Every export is recorded here.">Exports</Title>
      <form action="/admin/export" method="post" className={`${card} mb-6 flex flex-wrap items-end gap-3`}>
        <label className="text-sm font-medium">Leads received from<input type="date" name="from" required defaultValue={isoDay(istMonth())} className={`${input} mt-1`} /></label>
        <label className="text-sm font-medium">To<input type="date" name="to" required defaultValue={isoDay(new Date())} className={`${input} mt-1`} /></label>
        <button className={primary}>Download CSV for Excel</button>
      </form>
      {rows.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light">{["Who", "When", "Report", "Dates covered", "Rows"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-cement-light last:border-0"><td className={td}><b>{r.name}</b><span className="block text-xs text-charcoal/65">{r.email}</span></td><td className={`${td} whitespace-nowrap`}>{fmt(r.at)}</td><td className={td}>{r.record}</td><td className={`${td} whitespace-nowrap`}>{r.data.from} to {r.data.to}</td><td className={td}>{r.data.rows}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-charcoal/65">No exports yet.</p>}
    </>
  );
}
