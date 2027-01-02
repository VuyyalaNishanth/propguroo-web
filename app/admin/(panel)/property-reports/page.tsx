import Link from "next/link";
import { Title, card, td, th } from "@/components/admin/ui";
import { reportCode } from "@/lib/report";
import { appKeys } from "@/lib/server/apps";
import { listReports, type ReportLine } from "@/lib/server/growth";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

function status(r: ReportLine): [string, string] {
  if (r.state === "failed") return ["Not made, coins returned", "bg-cement-light text-charcoal/70"];
  if (r.state === "ready") return r.sent_at ? ["Sent", "bg-sage-soft text-[#46593b]"] : ["Approved, send it on WhatsApp", "bg-terracotta/15 text-terracotta-dark"];
  if (r.state === "checking") return [r.draft_error ? "No draft, needs you" : "Check the draft", "bg-terracotta/15 text-terracotta-dark"];
  return r.stale ? ["Draft stopped, ask again", "bg-terracotta/15 text-terracotta-dark"] : ["Claude is writing", "bg-navy/10 text-navy"];
}

export default async function PropertyReports() {
  await requireStaff("admin");
  const [list, key] = await Promise.all([listReports(), appKeys("claude").catch(() => null)]);
  return (
    <>
      <Title sub="Builders order these for coins. Nothing reaches a builder before you approve it.">Property reports</Title>
      {!key && <p className={`${card} mb-5 text-sm`}>Claude is not connected, so new reports come without a draft and you write them yourself. <Link prefetch={false} href="/admin/keys" className="font-semibold underline">Add the Claude key</Link></p>}
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-cement-light"><tr>{["Report", "Builder", "Ordered", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-cement-light">
            {list.map((r) => {
              const [t, tone] = status(r);
              return (
                <tr key={r.id}>
                  <td className={td}><Link prefetch={false} href={`/admin/property-reports/${r.id}`} className="font-semibold underline hover:text-terracotta-dark">{r.about.name}</Link><span className="block text-xs text-charcoal/65">{reportCode(r.no)}</span></td>
                  <td className={td}>{r.company}</td>
                  <td className={`${td} whitespace-nowrap`}>{fmt(r.created_at)}</td>
                  <td className={td}><span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{t}</span></td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={4} className={`${td} text-charcoal/70`}>No builder has ordered a report yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
