import { leadCode } from "@/lib/crm";
import { knownProject } from "@/lib/data";
import { exportLeads } from "@/lib/server/crm";
import { toCsv } from "@/lib/server/csv";
import { cleanMonth, logExport, marketingReport, masterReport, salesClosing, type MarketingRow } from "@/lib/server/reports";
import { requireStaff } from "@/lib/server/staff";
import { fmt, readRange } from "@/lib/server/time";

/** Admin only. POST, so a link on another site cannot trigger an export. The record is saved before the file is sent. */
export async function POST(req: Request) {
  const me = await requireStaff("admin");
  const f = await req.formData();
  const report = String(f.get("report") ?? "leads");
  let rows: unknown[][];
  let span: { from: string; to: string };

  if (report === "sales") {
    const month = cleanMonth(f.get("month"), "");
    if (!month) return new Response("Choose a month, then try again.", { status: 400 });
    span = { from: month, to: month };
    const data = await salesClosing(month);
    rows = [
      ["BDM", "Target bookings", "Bucket", "Commit", "Closed", "Target (lakh)", "Bucket (lakh)", "Commit (lakh)", "Closed (lakh)"],
      ...data.map((s) => [s.name, s.target_n, s.bucket_n, s.commit_n, s.closed_n, s.target_v, s.bucket_v, s.commit_v, s.closed_v]),
    ];
    await logExport(me, "Sales closing", { ...span, rows: data.length });
  } else {
    const r = readRange({ from: f.get("from"), to: f.get("to") });
    if (r.key !== "custom") return new Response("Choose a valid date range, then try again.", { status: 400 });
    span = { from: r.from, to: r.to };
    if (report === "marketing") {
      const m = await marketingReport(r);
      const line = (type: string) => (s: MarketingRow) => [type, s.name, s.leads, s.connected, s.converted];
      rows = [["Type", "Name", "Leads", "Connected", "Converted"], ...m.sources.map(line("Source")), ...m.campaigns.map(line("Campaign"))];
      await logExport(me, "Marketing report", { ...span, rows: rows.length - 1 });
    } else if (report === "master") {
      const m = await masterReport(r);
      rows = [["Property", "Builder", "Leads", "Connected", "Converted"], ...m.properties.map((p) => [p.property, p.builder, p.leads, p.connected, p.converted])];
      await logExport(me, "Master dashboard", { ...span, rows: m.properties.length });
    } else if (report === "leads") {
      const data = await exportLeads(me, r.start, r.end, span);
      rows = [
        ["Lead ID", "Received", "Name", "Phone", "Source", "Campaign", "Partner code", "Property", "Unit", "Stage", "Lost reason", "BDM", "Next date", "Price (lakh)", "Consent"],
        ...data.map((l) => [leadCode(l.no), fmt(l.created_at), l.name, l.phone, l.source, l.attribution.utm?.utm_campaign, l.attribution.cp, l.project && (knownProject(l.project)?.name ?? l.project), l.unit, l.stage, l.lost_reason, l.bdm, fmt(l.next_at), l.deal_lakh, l.consent]),
      ];
    } else return new Response("Unknown report.", { status: 400 });
  }
  const name = `propguroo-${report}-${span.from}${span.to === span.from ? "" : `-to-${span.to}`}.csv`;
  return new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}
