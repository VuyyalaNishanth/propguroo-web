import Link from "next/link";
import { ExportButton, ReportTabs } from "@/components/admin/ReportBar";
import TargetForm from "@/components/admin/TargetForm";
import { Title, card, input, outline, td, th } from "@/components/admin/ui";
import { formatPrice } from "@/lib/data";
import { cleanMonth, salesClosing } from "@/lib/server/reports";
import { requireStaff } from "@/lib/server/staff";
import { fmtMonth, isoDay } from "@/lib/server/time";

const PATH = "/admin/reports/sales";

export default async function Sales({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("admin");
  const q = await searchParams;
  const month = cleanMonth(q.month, isoDay(new Date()).slice(0, 7));
  const money = q.in === "rupees";
  const rows = await salesClosing(month);
  const show = (n: number | null) => (n === null ? "Not set" : money ? (n ? formatPrice(n) : "₹0") : String(n));
  const lines = rows.map((r) => ({ id: r.id, name: r.active ? r.name : `${r.name} (left)`, v: money ? [r.target_v, r.bucket_v, r.commit_v, r.closed_v] : [r.target_n, r.bucket_n, r.commit_n, r.closed_n] }));
  const total = [0, 1, 2, 3].map((i) => lines.reduce((t, l) => t + (l.v[i] ?? 0), 0));
  const Progress = ({ target, closed }: { target: number | null; closed: number }) => (
    <td className={`${td} min-w-36`}>
      {target ? (
        <>
          <span className="tabular">{Math.round((closed / target) * 100)}% of target</span>
          <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#4f9138]/20"><span className="block h-full rounded-full bg-[#4f9138]" style={{ width: `${Math.min(100, (closed / target) * 100)}%` }} /></span>
        </>
      ) : <span className="text-charcoal/65">No target</span>}
    </td>
  );
  return (
    <>
      <Title sub={fmtMonth(month)} right={<ExportButton report="sales" fields={{ month }} />}>Reports</Title>
      <ReportTabs path={PATH} />
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <form action={PATH} key={month} className="flex items-end gap-2">
          {money && <input type="hidden" name="in" value="rupees" />}
          <label className="grid text-xs font-medium text-charcoal/70">Month<input type="month" name="month" required defaultValue={month} className={`${input} mt-1 !w-44`} /></label>
          <button className={outline}>Show</button>
        </form>
        <div className="flex rounded-xl border border-charcoal/20 bg-white p-1">
          {[["bookings", "Bookings"], ["rupees", "Rupees"]].map(([k, label]) => {
            const on = (k === "rupees") === money;
            return <Link key={k} prefetch={false} href={`${PATH}?${new URLSearchParams({ month, in: k })}`} aria-current={on ? "true" : undefined} className={`inline-flex min-h-9 items-center rounded-lg px-4 text-sm font-semibold ${on ? "bg-navy text-limewash" : ""}`}>{label}</Link>;
          })}
        </div>
      </div>
      {lines.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light"><th className={th}>BDM</th>{["Target", "Bucket", "Commit", "Closed"].map((h) => <th key={h} className={`${th} !text-right`}>{h}</th>)}<th className={th}>Progress</th></tr></thead>
            <tbody>
              {[...lines, ...(lines.length > 1 ? [{ id: "total", name: "Team", v: total }] : [])].map((l) => (
                <tr key={l.id} className={`border-b border-cement-light last:border-0 ${l.id === "total" ? "bg-limewash/60 font-semibold" : ""}`}>
                  <td className={`${td} font-semibold`}>{l.name}</td>
                  {l.v.map((n, i) => <td key={i} className={`${td} whitespace-nowrap text-right tabular ${n === null ? "text-charcoal/65" : ""}`}>{show(n)}</td>)}
                  <Progress target={l.v[0]} closed={l.v[3] ?? 0} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className={`${card} text-sm text-charcoal/70`}>Add a BDM on the Team page first.</p>}
      <p className="mt-3 text-sm text-charcoal/65">Bucket is deals likely to close this month. Commit is deals the BDM promised, and is not counted again in Bucket. BDMs mark both on the buyer card.</p>
      {rows.some((r) => r.active) && <TargetForm key={month} month={month} staff={rows.filter((r) => r.active).map(({ id, name, target_n, target_v }) => ({ id, name, target_n, target_v }))} />}
    </>
  );
}
