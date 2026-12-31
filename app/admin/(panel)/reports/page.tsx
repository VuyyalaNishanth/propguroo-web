import PieChart from "@/components/admin/PieChart";
import { ExportButton, RangeBar, ReportTabs, span } from "@/components/admin/ReportBar";
import { Title, card, td, th } from "@/components/admin/ui";
import { PIES, masterReport, type Pie } from "@/lib/server/reports";
import { requireStaff } from "@/lib/server/staff";
import { readRange } from "@/lib/server/time";

const PATH = "/admin/reports";

export default async function Master({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("admin");
  const q = await searchParams;
  const range = readRange(q);
  const r = await masterReport(range);
  const dates: Record<string, string> = range.key === "custom" ? { from: range.from, to: range.to } : { range: range.key };
  const pie = typeof q.pie === "string" && Object.hasOwn(PIES, q.pie) ? (q.pie as Pie) : null;
  const slice = pie && r.pies[pie].slices.find((s) => s.key === q.slice);
  const lines = pie && slice ? r.pies[pie].lines(slice.key) : [];
  return (
    <>
      <Title sub={span(range)} right={<ExportButton report="master" fields={{ from: range.from, to: range.to }} />}>Reports</Title>
      <ReportTabs path={PATH} />
      <RangeBar path={PATH} range={range} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(PIES) as Pie[]).map((k) => {
          const p = r.pies[k];
          return (
            <section key={k} className={card}>
              <h2 className="font-serif text-xl">{PIES[k].title}</h2>
              <p className="mb-4 text-sm text-charcoal/65">{p.total} {p.total === 1 ? PIES[k].unit.slice(0, -1) : PIES[k].unit}{k === "calls" ? " made, by result" : ` received, by ${k === "bdms" ? "BDM" : "builder"}`}</p>
              {p.total ? (
                <PieChart total={p.total} unit={PIES[k].unit} selected={pie === k ? slice?.key : undefined} slices={p.slices.map((s) => ({ ...s, href: `${PATH}?${new URLSearchParams({ ...dates, pie: k, slice: s.key })}#properties` }))} />
              ) : <p className="py-10 text-center text-sm text-charcoal/65">Nothing in these dates.</p>}
            </section>
          );
        })}
      </div>
      <section id="properties" className="mt-7 scroll-mt-4">
        {pie && slice ? (
          <>
            <h2 className="mb-3 font-serif text-xl">{PIES[pie].title}: {slice.label}, by property</h2>
            <div className="overflow-x-auto rounded-2xl bg-white">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-cement-light"><th className={th}>Property</th><th className={`${th} !text-right capitalize`}>{PIES[pie].unit}</th></tr></thead>
                <tbody>{lines.map((l) => <tr key={l.property} className="border-b border-cement-light last:border-0"><td className={`${td} font-semibold`}>{l.property}</td><td className={`${td} text-right tabular`}>{l.n}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        ) : r.properties.length ? (
          <>
            <h2 className="font-serif text-xl">All properties</h2>
            <p className="mb-3 text-sm text-charcoal/65">Choose a slice above to see only its properties.</p>
            <div className="overflow-x-auto rounded-2xl bg-white">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-cement-light"><th className={th}>Property</th>{["Leads", "Connected", "Converted"].map((h) => <th key={h} className={`${th} !text-right`}>{h}</th>)}</tr></thead>
                <tbody>{r.properties.map((p) => <tr key={p.property} className="border-b border-cement-light last:border-0"><td className={td}><b>{p.property}</b><span className="block text-xs text-charcoal/65">{p.builder}</span></td>{[p.leads, p.connected, p.converted].map((n, i) => <td key={i} className={`${td} text-right tabular`}>{n}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </>
        ) : null}
      </section>
    </>
  );
}
