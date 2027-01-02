/** PropGuroo coins for builders: what moves them, and the badges. Amounts can be changed by admin. */

export const RULES = {
  signup: { label: "Join PropGuroo", note: "One time, for each company", amount: 500, spend: false },
  property: { label: "Add a property", note: "When you send it for review the first time. Corrections and later changes are free", amount: 10, spend: true },
  report: { label: "Make a property report", note: "Comes back if the report cannot be made", amount: 20, spend: true },
  like: { label: "A buyer likes your property", note: "Taken back if the buyer removes the like", amount: 1, spend: false },
  review: { label: "A buyer reviews your property", note: "Taken back if the buyer deletes the review", amount: 5, spend: false },
  visit: { label: "A buyer books a visit", note: "When PropGuroo confirms the visit with the buyer", amount: 5, spend: false },
} as const;
export type Rule = keyof typeof RULES;
/** What happens when a buyer does something. Each pays once per buyer and property. */
export type BuyerAction = "like" | "review" | "visit";
export const MAX_RULE = 10_000;
export const MAX_CORRECTION = 100_000;

/** One line of the history, in words. */
export function movement(m: { kind: string; amount: number; note: string | null }, property?: string): string {
  const at = property ? `, ${property}` : "";
  const back = m.amount < 0;
  if (m.kind === "signup") return "Welcome to PropGuroo";
  if (m.kind === "property") return `Property added${at}`;
  if (m.kind === "report") return `${back ? "Property report" : "Report not made, coins returned"}${at}`;
  if (m.kind === "like") return `${back ? "Likes removed" : "Buyer likes"}${at}`;
  if (m.kind === "review") return `${back ? "Review deleted" : "Buyer review"}${at}`;
  if (m.kind === "visit") return `Visit booked${at}`;
  return `PropGuroo ${back ? "took" : "added"} coins: ${m.note ?? ""}`;
}
export const coins = (n: number) => `${n.toLocaleString("en-IN")} ${Math.abs(n) === 1 ? "coin" : "coins"}`;
export const signed = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n).toLocaleString("en-IN")}`;

export const BADGES = [
  { name: "On the website", how: "Get your first property approved", of: "live", need: 1 },
  { name: "First deal", how: "Complete 1 deal", of: "deals", need: 1 },
  { name: "5 deals", how: "Complete 5 deals", of: "deals", need: 5 },
  { name: "10 deals", how: "Complete 10 deals", of: "deals", need: 10 },
] as const;
