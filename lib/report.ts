/** Property growth reports: what one contains and the rules it must pass before a builder sees it. */

export const PAPERS = [
  { kind: "RERA certificate", needed: true },
  { kind: "Approved plan", needed: true },
  { kind: "Land survey", needed: true },
  { kind: "Encumbrance certificate", needed: false },
] as const;
export interface Paper {
  kind: string;
  id: string;
  name: string;
}
export type ReportState = "drafting" | "checking" | "ready" | "failed";

export interface Growth {
  /** null until the team decides */
  good: boolean | null;
  text: string;
}
export interface Fact {
  label: string;
  value: string;
  source: string;
  url: string;
}
export interface Graph {
  title: string;
  unit: string;
  source: string;
  url: string;
  /** values stay as typed, so a half-finished report can be saved */
  points: { label: string; value: string }[];
}
export interface Source {
  name: string;
  url: string;
}
export interface Report {
  past: Growth;
  future: Growth;
  facts: Fact[];
  graphs: Graph[];
  /** where the two growth texts come from */
  sources: Source[];
}
/** Only for the team: never in the PDF and never shown to the builder. */
export interface Hints {
  past: boolean | null;
  future: boolean | null;
  notes: string[];
}
export const MAX = { facts: 14, graphs: 4, points: 12, sources: 15 };
export const emptyReport = (): Report => ({ past: { good: null, text: "" }, future: { good: null, text: "" }, facts: [], graphs: [], sources: [] });
export const reportCode = (no: number) => `PR-${no}`;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, max) : "");
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const link = (v: unknown) => {
  const u = str(v, 500);
  return /^https?:\/\/[^\s"<>]+$/i.test(u) ? u : "";
};
/** Keeps known fields only, with sensible lengths. Used for Claude's answer and for what the team sends. */
export function cleanReport(input: unknown): Report {
  const r = obj(input);
  const growth = (v: unknown): Growth => ({ good: typeof obj(v).good === "boolean" ? (obj(v).good as boolean) : null, text: str(obj(v).text, 1500) });
  return {
    past: growth(r.past), future: growth(r.future),
    facts: list(r.facts, MAX.facts).map((f) => ({ label: str(f.label, 60), value: str(f.value, 160), source: str(f.source, 120), url: link(f.url) })),
    graphs: list(r.graphs, MAX.graphs).map((g) => ({
      title: str(g.title, 90), unit: str(g.unit, 30), source: str(g.source, 120), url: link(g.url),
      points: list(g.points, MAX.points).map((p) => ({ label: str(p.label, 20), value: str(typeof p.value === "number" ? String(p.value) : p.value, 16) })),
    })),
    sources: list(r.sources, MAX.sources).map((s) => ({ name: str(s.name, 120), url: link(s.url) })),
  };
}

export const amount = (v: string) => (/^-?\d[\d,]*(\.\d+)?$/.test(v.trim()) ? Number(v.replace(/,/g, "")) : null);

/** The report never shows a price, a market value or a range. */
const MONEY = /₹|\brs\.?\s*\d|\brupees?\b|\binr\b|\b\d[\d,.]*\s*(?:lakhs?|lacs?|crores?|cr)\b|\$\s*\d|\bper\s*(?:sq\b\.?\s*(?:ft|feet|yards?|m)\b|square\s*(?:foot|feet|yards?|met(?:er|re)s?)\b)/i;
export const showsMoney = (s: string) => MONEY.test(s);

/** What still stops this report from going out, in words. Empty means it can be approved. */
export function reportProblems(r: Report): string[] {
  const out: string[] = [];
  for (const [k, name] of [["past", "Past growth"], ["future", "Future growth"]] as const) {
    if (r[k].good === null) out.push(`${name}: choose good or not good.`);
    if (r[k].text.length < 40) out.push(`${name}: write the reason in at least 40 characters.`);
  }
  if (!r.facts.length) out.push("Add at least one location fact.");
  r.facts.forEach((f, i) => (!f.label || !f.value || !f.source) && out.push(`Location fact ${i + 1}: fill in the name, the value and the source.`));
  if (!r.graphs.length) out.push("Add at least one graph.");
  r.graphs.forEach((g, i) => {
    if (!g.title || !g.source) out.push(`Graph ${i + 1}: fill in the title and the source.`);
    if (g.points.length < 2) out.push(`Graph ${i + 1}: add at least 2 points.`);
    if (g.points.some((p) => !p.label || amount(p.value) === null)) out.push(`Graph ${i + 1}: every point needs a name and a number.`);
  });
  if (!r.sources.length || r.sources.some((s) => !s.name)) out.push("Name the sources of the growth texts.");
  const texts: [string, string[]][] = [
    ["Past growth", [r.past.text]], ["Future growth", [r.future.text]],
    ...r.facts.map((f, i): [string, string[]] => [`Location fact ${i + 1}`, [f.label, f.value, f.source]]),
    ...r.graphs.map((g, i): [string, string[]] => [`Graph ${i + 1}`, [g.title, g.unit, g.source, ...g.points.map((p) => p.label)]]),
    ["Sources", r.sources.map((s) => s.name)],
  ];
  for (const [where, t] of texts) if (t.some(showsMoney)) out.push(`${where}: take out the amount of money. A report never shows a price. Write counts of people in thousands or millions.`);
  return out;
}
