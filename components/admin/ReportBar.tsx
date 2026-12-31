import Link from "next/link";
import { RANGES, fmtDay, type Range } from "@/lib/server/time";
import { input, outline } from "./ui";

const TABS = [["/admin/reports", "Master dashboard"], ["/admin/reports/marketing", "Marketing"], ["/admin/reports/sales", "Sales closing"]];

export function ReportTabs({ path }: { path: string }) {
  return (
    <nav aria-label="Reports" className="no-scrollbar mb-6 flex gap-6 overflow-x-auto border-b border-charcoal/15">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} prefetch={false} aria-current={path === href ? "page" : undefined} className={`-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-semibold ${path === href ? "border-terracotta-dark text-charcoal" : "border-transparent text-charcoal/65 hover:text-charcoal"}`}>{label}</Link>
      ))}
    </nav>
  );
}

export function RangeBar({ path, range }: { path: string; range: Range }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-x-5 gap-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(RANGES).map(([k, [label]]) => (
          <Link key={k} prefetch={false} href={`${path}?range=${k}`} aria-current={range.key === k ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 text-sm font-semibold ${range.key === k ? "border-navy bg-navy text-limewash" : "border-charcoal/20 bg-white"}`}>{label}</Link>
        ))}
      </div>
      <form action={path} key={`${range.from}${range.to}`} className="flex flex-wrap items-end gap-2">
        <label className="grid text-xs font-medium text-charcoal/70">From<input type="date" name="from" required defaultValue={range.from} className={`${input} mt-1 !w-36`} /></label>
        <label className="grid text-xs font-medium text-charcoal/70">To<input type="date" name="to" required defaultValue={range.to} className={`${input} mt-1 !w-36`} /></label>
        <button className={outline}>Show</button>
      </form>
    </div>
  );
}

export const span = (r: Range) => (r.from === r.to ? fmtDay(r.from) : `${fmtDay(r.from)} to ${fmtDay(r.to)}`);

export function ExportButton({ report, fields }: { report: string; fields: Record<string, string> }) {
  return (
    <form action="/admin/export" method="post">
      <input type="hidden" name="report" value={report} />
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={outline}>Export</button>
    </form>
  );
}
