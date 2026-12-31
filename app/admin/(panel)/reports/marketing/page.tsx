import { ExportButton, RangeBar, ReportTabs, span } from "@/components/admin/ReportBar";
import { Title, card, td, th } from "@/components/admin/ui";
import { marketingReport, type MarketingRow } from "@/lib/server/reports";
import { requireStaff } from "@/lib/server/staff";
import { readRange } from "@/lib/server/time";

const PATH = "/admin/reports/marketing";
const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");

function Rate({ n, of }: { n: number; of: number }) {
  return (
    <td className={`${td} tabular`}>
      <span className="flex justify-between gap-3"><b>{n}</b><span className="text-charcoal/65">{pct(n, of)}</span></span>
      <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#2a5da8]/15"><span className="block h-full rounded-full bg-[#2a5da8]" style={{ width: of ? `${(n / of) * 100}%` : 0 }} /></span>
    </td>
  );
}
function Table({ first, rows, total }: { first: string; rows: MarketingRow[]; total?: MarketingRow }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-cement-light"><th className={th}>{first}</th><th className={`${th} !text-right`}>Leads</th><th className={`${th} w-[26%]`}>Connected</th><th className={`${th} w-[26%]`}>Converted</th></tr></thead>
        <tbody>
          {[...rows, ...(total && rows.length > 1 ? [total] : [])].map((r) => (
            <tr key={r === total ? "=total" : r.name} className={`border-b border-cement-light last:border-0 ${r === total ? "bg-limewash/60" : ""}`}>
              <td className={`${td} font-semibold [overflow-wrap:anywhere]`}>{r.name}</td><td className={`${td} text-right font-semibold tabular`}>{r.leads}</td><Rate n={r.connected} of={r.leads} /><Rate n={r.converted} of={r.leads} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function Marketing({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("admin");
  const range = readRange(await searchParams);
  const m = await marketingReport(range);
  return (
    <>
      <Title sub={span(range)} right={<ExportButton report="marketing" fields={{ from: range.from, to: range.to }} />}>Reports</Title>
      <ReportTabs path={PATH} />
      <RangeBar path={PATH} range={range} />
      {m.total.leads ? (
        <>
          <h2 className="mb-3 font-serif text-xl">Where leads came from</h2>
          <Table first="Source" rows={m.sources} total={m.total} />
          <p className="mt-3 text-sm text-charcoal/65">Counts the leads received in these dates. Connected means the buyer answered a call. Converted means the buyer booked, even if that happened later.</p>
          {!!m.campaigns.length && <><h2 className="mb-3 mt-7 font-serif text-xl">Website campaigns</h2><Table first="Campaign" rows={m.campaigns} /></>}
        </>
      ) : <p className={`${card} text-sm text-charcoal/70`}>No leads were received in these dates.</p>}
    </>
  );
}
