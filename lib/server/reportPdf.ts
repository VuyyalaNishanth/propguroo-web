/** The report as a PDF: graphs are drawn as shapes, and every page carries the PropGuroo watermark. */

import PDFDocument from "pdfkit";
import { amount, type Graph, type Report } from "@/lib/report";
import type { About } from "./reportDraft";

const C = { navy: "#0e182a", ink: "#2b2a28", soft: "#66635e", line: "#d9d5cc", terracotta: "#a9532f", green: "#46593b", sage: "#e6ebe1", rose: "#f6e5dc", sand: "#f5f2ec" };
const M = 50;
const W = 595.28 - 2 * M;
const BOTTOM = 841.89 - 64;

/** The built-in PDF fonts know Western letters only. Anything else would print as a wrong sign. */
const plain = (s: string) =>
  s.normalize("NFC").replace(/[→➔]/g, "to").replace(/−/g, "-").replace(/≥/g, "at least ").replace(/≤/g, "at most ").replace(/[\u00a0\u2009\u202f]/g, " ").replace(/[^\n\x20-\x7e\u00a1-\u00ff–—‘’“”•…]/g, "").trim();
/** The browser's own rule about ends of addresses: no spaces, letters and signs only. */
const safeUrl = (u: string) => (/^https?:\/\/[\x21-\x7e]+$/.test(u) ? u : "");

export async function reportPdf(r: { code: string; about: About; content: Report; date: string; draft: boolean }): Promise<Buffer> {
  const d = new PDFDocument({ size: "A4", margins: { top: M, left: M, right: M, bottom: 0 }, bufferPages: true, info: { Title: `Property growth report ${r.code}`, Author: "PropGuroo" } });
  const parts: Buffer[] = [];
  const done = new Promise<Buffer>((ok, fail) => {
    d.on("data", (b: Buffer) => parts.push(b));
    d.on("end", () => ok(Buffer.concat(parts)));
    d.on("error", fail);
  });
  const { content: c, about: a } = r;

  const watermark = () => {
    const { x, y } = d;
    d.save().rotate(-35, { origin: [297, 421] }).font("Helvetica-Bold").fontSize(r.draft ? 74 : 88).fillColor(C.navy).fillOpacity(0.06).text(r.draft ? "DRAFT PropGuroo" : "PropGuroo", -60, 380, { width: 715, align: "center", lineBreak: false }).restore();
    d.fillOpacity(1);
    d.x = x;
    d.y = y;
  };
  const room = (h: number) => {
    if (d.y + h <= BOTTOM) return;
    d.addPage();
    d.x = M;
    d.y = M;
  };
  const text = (s: string, o: { size?: number; font?: string; color?: string; gap?: number; width?: number; x?: number } = {}) => {
    d.font(o.font ?? "Helvetica").fontSize(o.size ?? 10.5).fillColor(o.color ?? C.ink);
    const width = o.width ?? W;
    // Line by line, so a long text runs over to the next page and never into the page foot.
    const high = d.currentLineHeight(true) + 2.5;
    const put = (line: string) => {
      room(high);
      const y = d.y;
      d.fillColor(o.color ?? C.ink).text(line, o.x ?? M, y, { lineBreak: false }); // a new page starts in black
      d.x = M;
      d.y = y + high;
    };
    for (const para of plain(s).split("\n")) {
      let line = "";
      for (let word of para.split(/ +/)) {
        if (line && d.widthOfString(`${line} ${word}`) > width) {
          put(line);
          line = "";
        }
        while (d.widthOfString(word) > width) {
          let n = word.length - 1;
          while (n > 1 && d.widthOfString(word.slice(0, n)) > width) n--;
          put(word.slice(0, n));
          word = word.slice(n);
        }
        line = line ? `${line} ${word}` : word;
      }
      put(line || " ");
    }
    d.y += o.gap ?? 6;
  };
  const heading = (s: string, keep = 60) => {
    room(34 + keep);
    d.y += 12;
    text(s, { size: 15, font: "Times-Bold", color: C.navy, gap: 6 });
  };

  /* top */
  d.rect(0, 0, 595.28, 118).fill(C.navy);
  d.font("Helvetica-Bold").fontSize(13).fillColor("#f5f2ec").text("PropGuroo", M, 30);
  d.font("Helvetica").fontSize(9).fillColor("#c9c6bf").text(`${r.code}   ${r.draft ? "Draft, not checked yet" : r.date}`, M, 32, { width: W, align: "right" });
  d.font("Times-Bold").fontSize(25).fillColor("#ffffff").text("Property growth report", M, 62);
  d.x = M;
  d.y = 138;
  text(a.name, { size: 19, font: "Times-Bold", color: C.navy, gap: 2 });
  text([`${a.area}, Bangalore`, `by ${a.builder}`].join("  |  "), { color: C.soft, gap: 2 });
  text([a.rera && `RERA ${a.rera}`, a.status, a.possession && `Possession: ${a.possession}`].filter(Boolean).join("  |  "), { size: 9.5, color: C.soft, gap: 12 });

  /* the two answers */
  const box = (W - 14) / 2;
  const top = d.y;
  ([["Past growth", c.past.good], ["Future growth, an estimate", c.future.good]] as const).forEach(([label, good], i) => {
    const x = M + i * (box + 14);
    d.roundedRect(x, top, box, 62, 8).fill(good === null ? C.sand : good ? C.sage : C.rose);
    d.font("Helvetica").fontSize(9.5).fillColor(C.soft).text(label, x + 14, top + 12);
    d.font("Times-Bold").fontSize(21).fillColor(good === null ? C.soft : good ? C.green : C.terracotta).text(good === null ? "Not decided" : good ? "Good" : "Not good", x + 14, top + 28);
  });
  d.x = M;
  d.y = top + 68;
  heading("Past growth");
  text(c.past.text || "-");
  heading("Future growth");
  text(c.future.text || "-", { gap: 4 });
  text("This part is an estimate. Planned works can be late or cancelled, and no result is promised.", { size: 9.5, font: "Helvetica-Oblique", color: C.soft });

  /* facts, each with the number of its source */
  const sources: { name: string; url: string }[] = [];
  const cite = (name: string, url: string) => {
    let i = sources.findIndex((s) => s.name === name && s.url === url);
    if (i < 0) i = sources.push({ name, url }) - 1;
    return i + 1;
  };
  c.sources.forEach((s) => cite(s.name, s.url));
  if (c.facts.length) {
    heading("The location");
    for (const f of c.facts) {
      const n = cite(f.source, f.url);
      const [l, v] = [plain(f.label), `${plain(f.value)}  [${n}]`];
      d.font("Helvetica").fontSize(10.5);
      const h = Math.max(d.heightOfString(l, { width: 170 }), d.heightOfString(v, { width: W - 190 }));
      room(h + 14);
      const y = d.y;
      d.fillColor(C.soft).text(l, M, y + 6, { width: 170 });
      d.fillColor(C.ink).text(v, M + 190, y + 6, { width: W - 190 });
      d.moveTo(M, y + h + 13).lineTo(M + W, y + h + 13).lineWidth(0.5).strokeColor(C.line).stroke();
      d.x = M;
      d.y = y + h + 14;
    }
  }

  c.graphs.forEach((g, i) => {
    if (!i) heading("Graphs", 190);
    graph(d, g, cite(g.source, g.url), room);
  });

  heading("Sources");
  sources.forEach((s, i) => {
    const url = safeUrl(s.url);
    text(`${i + 1}.  ${s.name}`, { size: 9.5, gap: url ? 0 : 5 });
    if (url) {
      const shown = url.length > 95 ? `${url.slice(0, 92)}...` : url;
      room(14);
      d.font("Helvetica").fontSize(8.5).fillColor(C.terracotta).text(shown, M + 16, d.y, { width: W - 16, link: url });
      d.y += 5;
    }
  });
  heading("About this report", 50);
  text(`${r.draft ? "This is a draft for the PropGuroo team." : `Checked by the PropGuroo team on ${r.date}.`} It describes growth and the location only. It is not a valuation, it gives no price, market value or price range, and it is not investment or legal advice. Facts are as stated by the sources on the date of this report.`, { size: 9.5, color: C.soft });

  const { count } = d.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    d.switchToPage(i);
    watermark();
    d.font("Helvetica").fontSize(8.5).fillColor(C.soft).text(`PropGuroo  |  ${r.code}  |  Page ${i + 1} of ${count}`, M, 841.89 - 36, { width: W, align: "center", lineBreak: false });
  }
  d.end();
  return done;
}

/** Years make a line, anything else makes bars. One colour, because there is one series. */
function graph(d: PDFKit.PDFDocument, g: Graph, source: number, room: (h: number) => void) {
  const pts = g.points.map((p) => ({ label: plain(p.label), v: amount(p.value), shown: plain(p.value) })).filter((p): p is { label: string; v: number; shown: string } => p.v !== null);
  room(190);
  const y0 = d.y;
  d.font("Helvetica-Bold").fontSize(10.5).fillColor(C.ink).text(`${plain(g.title)}  [${source}]`, M, y0, { width: W });
  const top = d.y + 4;
  if (g.unit) d.font("Helvetica").fontSize(9).fillColor(C.soft).text(plain(g.unit), M, top, { width: W });
  const [plotTop, plotH] = [top + 32, 96];
  const max = Math.max(0, ...pts.map((p) => p.v));
  const min = Math.min(0, ...pts.map((p) => p.v));
  const at = (v: number) => plotTop + plotH - ((v - min) / (max - min || 1)) * plotH;
  const step = W / Math.max(1, pts.length);
  const mid = (i: number) => M + step * (i + 0.5);
  d.moveTo(M, at(0)).lineTo(M + W, at(0)).lineWidth(0.7).strokeColor(C.line).stroke();
  const years = pts.length > 2 && pts.every((p) => /^(?:FY\s?)?(?:19|20)\d\d(?:-\d\d)?$/.test(p.label));
  if (years) {
    pts.forEach((p, i) => (i ? d.lineTo(mid(i), at(p.v)) : d.moveTo(mid(i), at(p.v))));
    d.lineWidth(2).lineJoin("round").strokeColor(C.navy).stroke();
    pts.forEach((p, i) => d.circle(mid(i), at(p.v), 4).lineWidth(2).fillAndStroke(C.navy, "#ffffff"));
  } else {
    const bar = Math.min(46, step * 0.6);
    pts.forEach((p, i) => d.rect(mid(i) - bar / 2, Math.min(at(p.v), at(0)), bar, Math.max(1, Math.abs(at(p.v) - at(0)))).fill(C.navy));
  }
  pts.forEach((p, i) => {
    d.font("Helvetica-Bold").fontSize(8.5).fillColor(C.ink).text(p.shown, mid(i) - step / 2, (p.v < 0 ? at(0) : at(p.v)) - 16, { width: step, align: "center", lineBreak: false });
    d.font("Helvetica").fontSize(8.5).fillColor(C.soft).text(p.label, mid(i) - step / 2 + 2, plotTop + plotH + 7, { width: step - 4, align: "center", height: 20, ellipsis: true });
  });
  d.x = M;
  d.y = plotTop + plotH + 38;
}
