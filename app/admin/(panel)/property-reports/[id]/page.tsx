import Link from "next/link";
import { notFound } from "next/navigation";
import { Refresh } from "@/components/admin/Refresh";
import { FailReport, ReportEditor, Step } from "@/components/admin/ReportEditor";
import { Title, card, outline } from "@/components/admin/ui";
import { reportCode } from "@/lib/report";
import { openReport } from "@/lib/server/growth";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

export default async function CheckReport({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("admin");
  const r = await openReport((await params).id);
  if (!r) notFound();
  const hi = encodeURIComponent(`Hello ${r.by}, your PropGuroo growth report for ${r.about.name} is ready. Please see the PDF. Report ${reportCode(r.no)}.`);
  const facts = [["Area", r.about.area], ["RERA number", r.about.rera || "Not given"], ["Status", r.about.status], ["Ordered by", `${r.by}, ${fmt(r.created_at)}`], ["WhatsApp", `+91 ${r.phone}`]];
  return (
    <>
      <Link href="/admin/property-reports" prefetch={false} className="mb-2 inline-block py-1 text-sm underline">All property reports</Link>
      <Title sub={`${reportCode(r.no)}, ${r.company}`} right={r.state === "checking" || r.state === "ready" ? <a href={`/admin/report-pdf/${r.id}`} className={outline}>{r.state === "ready" ? "Download PDF" : "Download the draft PDF"}</a> : undefined}>{r.about.name}</Title>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {r.state === "drafting" && (r.stale ? (
            <section className={`${card} space-y-3`}><p className="text-sm">The draft stopped before it was finished, for example because the server was restarted.</p><Step id={r.id} step="again" label="Ask Claude again" /></section>
          ) : <section className={card}><Refresh seconds={10} /><p className="font-semibold">Claude is writing the first draft</p><p className="mt-1 text-sm text-charcoal/70">It reads the papers and searches the web, which can take several minutes. This page updates by itself, and you can leave it.</p></section>)}
          {r.state === "checking" && <ReportEditor key={`${r.id}${r.rev}`} id={r.id} rev={r.rev} start={r.content} hints={r.hints} problem={r.draft_error} />}
          {r.state === "ready" && (
            <section className={`${card} space-y-4`}>
              <h2 className="font-serif text-xl">{r.sent_at ? "Sent" : "Send it on WhatsApp"}</h2>
              {r.sent_at ? <p className="text-sm">Sent {fmt(r.sent_at)}. The builder can also download it in the builder portal.</p> : (
                <ol className="list-decimal space-y-3 pl-5 text-sm">
                  <li><a href={`/admin/report-pdf/${r.id}`} className="font-semibold underline">Download the PDF</a></li>
                  <li><a href={`https://wa.me/91${r.phone}?text=${hi}`} target="_blank" rel="noreferrer" className="font-semibold underline">Open the WhatsApp chat</a> and attach the PDF</li>
                  <li>Then mark it here. The builder can already download it in the builder portal.</li>
                </ol>
              )}
              <div className="flex flex-wrap gap-3">{!r.sent_at && <Step id={r.id} step="sent" label="I sent it" main />}<Step id={r.id} step="reopen" label="Correct it again" /></div>
              <p className="text-sm text-charcoal/65">While you correct it, the builder cannot download it from the portal. A PDF that you already sent stays with them.</p>
            </section>
          )}
          {r.state === "failed" && <section className={card}><p className="font-semibold">This report was not made</p><p className="mt-1 text-sm [overflow-wrap:anywhere]">{r.fail_reason}. The coins went back to the builder.</p></section>}
        </div>
        <aside className="space-y-5">
          <section className={card}>
            <h2 className="font-serif text-xl">Order</h2>
            <dl className="mt-2 divide-y divide-cement-light text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-charcoal/65">{k}</dt><dd className="text-right [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
            <h3 className="mt-3 text-sm font-semibold">Papers</h3>
            <ul className="text-sm">{r.papers.map((p) => <li key={p.id} className="py-1 [overflow-wrap:anywhere]">{p.kind}: <a href={`/admin/documents/${p.id}`} className="underline">{p.name}</a></li>)}</ul>
          </section>
          {(r.state === "checking" || r.state === "drafting") && <section className={card}><FailReport id={r.id} /></section>}
        </aside>
      </div>
    </>
  );
}
