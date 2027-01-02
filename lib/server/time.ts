/** Bangalore time. India has no daylight saving, so a fixed offset is exact. */
const IST = 5.5 * 3600_000;
const MIN = 60_000;

/** Working hours: 9:30 am to 7 pm, every day of the week. */
export const OPENS = 9.5;
export const CLOSES = 19;
export const FIRST_CALL_MINUTES = 15;

/** Midnight in Bangalore, `days` from today. */
export function istDay(days = 0, now = new Date()) {
  const d = new Date(now.getTime() + IST);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days) - IST);
}
export function istMonth(now = new Date()) {
  const d = new Date(now.getTime() + IST);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - IST);
}
/** `minutes` from now, or from the next opening time when that falls outside working hours. */
export function workingTime(minutes: number, now = new Date()) {
  const open = istDay(0, now).getTime() + OPENS * 60 * MIN;
  const close = istDay(0, now).getTime() + CLOSES * 60 * MIN;
  const t = now.getTime();
  if (t < open) return new Date(open + minutes * MIN);
  if (t + minutes * MIN > close) return new Date(open + 24 * 60 * MIN + minutes * MIN);
  return new Date(t + minutes * MIN);
}
/** "2027-01-02" + "11:30" typed by staff in India → an exact time, or null. */
export function fromIst(date: string, time: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(time)) return null;
  const d = new Date(`${date}T${time}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}
export const isoDay = (d: Date) => new Date(d.getTime() + IST).toISOString().slice(0, 10);
export const fmt = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
/** "2027-01" → "January 2027" */
export const fmtMonth = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/* ---------- Report dates ---------- */

export const RANGES = { day: ["Today", 1], week: ["7 days", 7], month: ["30 days", 30], "3m": ["3 months", 90], "6m": ["6 months", 180], "1y": ["1 year", 365] } as const;
export interface Range {
  key: string;
  /** first and last day, both included */
  from: string;
  to: string;
  start: Date;
  /** midnight after the last day */
  end: Date;
}
/** Reads ?range=week or ?from=…&to=…; anything invalid falls back to 30 days. */
export function readRange(p: { range?: unknown; from?: unknown; to?: unknown }, now = new Date()): Range {
  const a = fromIst(String(p.from ?? ""), "00:00");
  const b = fromIst(String(p.to ?? ""), "00:00");
  if (a && b && a <= b) return { key: "custom", from: isoDay(a), to: isoDay(b), start: a, end: new Date(b.getTime() + 24 * 60 * MIN) };
  const key = typeof p.range === "string" && Object.hasOwn(RANGES, p.range) ? (p.range as keyof typeof RANGES) : "month";
  const start = istDay(1 - RANGES[key][1], now);
  return { key, from: isoDay(start), to: isoDay(now), start, end: istDay(1, now) };
}
export const fmtDay = (d: string) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
/** Reads ?page=2; anything else is the first page. */
export const pageNo = (v: unknown) => (typeof v === "string" && /^[1-9]\d{0,3}$/.test(v) ? Number(v) : 1);
