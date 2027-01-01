/** Many unit types from one Excel or CSV sheet. */

import crypto from "node:crypto";
import { FACINGS, KINDS, MAX_UNITS, emptyUnit, num, type DraftUnit } from "@/lib/listing";
import { readTable } from "./sheet";

const HEADS = ["Name", "Type", "BHK", "Size sq ft", "Facing", "Floors", "Price lakh", "PropGuroo price lakh", "Units left"] as const;
/** "3 to 9" and not "3-9", which Excel turns into a date. */
export const TEMPLATE = [[...HEADS], ["2 BHK east", "Flat", "2", "1180", "east", "3 to 9", "129", "", "12"], ["3 BHK north", "Flat", "3", "1620", "north", "2 to 11", "174", "161", "8"]];

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
export async function readUnits(file: unknown): Promise<{ error: string } | { units: DraftUnit[]; problems: string[] }> {
  const table = await readTable(file);
  if ("error" in table) return table;
  const head = (table[0] ?? []).map(plain);
  const at = HEADS.map((h) => head.indexOf(plain(h)));
  const missing = HEADS.filter((h, i) => at[i] < 0 && ["Name", "Type", "Size sq ft", "Price lakh", "Units left"].includes(h));
  if (missing.length) return { error: `The first row needs these headings: ${missing.join(", ")}. Download the sample sheet to start.` };
  const rows = table.slice(1).map((r, i) => ({ n: i + 2, v: at.map((c) => (c < 0 ? "" : (r[c] ?? "").trim())) })).filter((r) => r.v.some(Boolean));
  if (!rows.length) return { error: "The sheet has headings but no units." };
  if (rows.length > MAX_UNITS) return { error: `The sheet has ${rows.length} units. The limit is ${MAX_UNITS}.` };
  const problems: string[] = [];
  const units = rows.map(({ n, v: [label, type, bhk, size, facing, floors, price, deal, left] }) => {
    const kind = Object.entries(KINDS).find(([k, name]) => [k, plain(name), `${k}s`].includes(plain(type)))?.[0] ?? (plain(type) === "apartment" ? "flat" : "");
    const face = facing.toLowerCase().replace(/[\s_]+/g, "-");
    const bad: string[] = [];
    if (!label) bad.push("no name");
    if (!kind) bad.push(`type “${type.slice(0, 20)}” is not flat, villa, duplex or plot`);
    if (facing && !FACINGS.includes(face)) bad.push(`facing “${facing.slice(0, 20)}” is not known`);
    if (/GMT|\d{4}-\d\d-\d\d/.test(floors)) bad.push("Excel changed the floors to a date, write 3 to 9");
    for (const [name, x] of [["size", size], ["price", price], ["units left", left]]) if (Number.isNaN(num(x))) bad.push(`${name} is not a number`);
    if (bad.length) problems.push(`Row ${n}: ${bad.join(", ")}.`);
    return { ...emptyUnit(`new-${crypto.randomUUID().slice(0, 8)}`), label: label.slice(0, 50), kind: kind || "flat", bhk: bhk.slice(0, 3), sqft: size.slice(0, 10), facing: FACINGS.includes(face) ? face : "", floors: /GMT|\d{4}-\d\d-\d\d/.test(floors) ? "" : floors.slice(0, 20), price: price.slice(0, 12), deal: deal.slice(0, 12), left: left.slice(0, 7) };
  });
  return { units, problems };
}
