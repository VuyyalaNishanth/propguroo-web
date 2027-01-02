import crypto from "node:crypto";
import { Title, card, outline } from "@/components/admin/ui";
import { OrderReport } from "@/components/builder/ReportForm";
import { Refresh } from "@/components/admin/Refresh";
import { reportCode } from "@/lib/report";
import { requireBuilder } from "@/lib/server/builders";
import { reportCost } from "@/lib/server/coins";
import { myReports, reportChoices } from "@/lib/server/growth";
import { fmt } from "@/lib/server/time";

export default async function Reports() {
  const b = await requireBuilder();
  const [list, choices, price] = await Promise.all([myReports(b), reportChoices(b), reportCost(b)]);
  const busy = list.some((r) => r.state === "drafting" || r.state === "checking");
  return (
    <>
      <Title sub="Was growth around your property good, and is it likely to stay good? Every report is checked by our team.">Property reports</Title>
      {busy && <Refresh seconds={60} />}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_400px]">
        <ul className="space-y-4">
          {list.map((r) => (
            <li key={r.id} className={`${card} flex flex-wrap items-center justify-between gap-4`}>
              <div className="min-w-0 flex-1 basis-52">
                <h2 className="font-serif text-xl [overflow-wrap:anywhere]">{r.name}</h2>
                <p className="text-sm text-charcoal/65">{reportCode(r.no)}, ordered {fmt(r.created_at)}</p>
                <p className={`mt-1 text-sm [overflow-wrap:anywhere] ${r.state === "failed" ? "text-terracotta-dark" : ""}`}>
                  {r.state === "ready" ? `Ready since ${fmt(r.approved_at)}${r.sent_at ? ", sent on WhatsApp" : ""}` : r.state === "failed" ? `Could not be made, your coins are back: ${r.fail_reason}` : "Our team is working on it"}
                </p>
              </div>
              {r.state === "ready" && <a href={`/builder/report-pdf/${r.id}`} className={outline}>Download PDF</a>}
            </li>
          ))}
          {!list.length && <li className={`${card} text-sm text-charcoal/70`}>No reports yet. Order your first one here.</li>}
        </ul>
        <OrderReport id={crypto.randomUUID()} choices={choices} price={price} />
      </div>
    </>
  );
}
