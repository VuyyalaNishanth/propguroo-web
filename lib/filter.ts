import { cityName, isHotDeal, type Project, type UnitKind } from "./data";

export interface Filters {
  /** "lo-hi" in lakh */
  budget?: string;
  /** unit kinds, or "flat-3" style BHK filters */
  kinds?: string[];
  /** city slug (location toggle in the header); areas are only matched inside the city */
  city?: string;
  locs?: string[];
  bhk?: number[];
  /** availability: possession stage, or only new launches / only Hot Deal units */
  possession?: "ready" | "under-construction" | "new-launch" | "hot-deal";
  amenities?: string[];
  builders?: string[];
  /** free text from the search box: every word must appear in the project's name, area, builder, status, type or BHK */
  q?: string;
}

function inBudget(lakh: number, budget?: string) {
  if (!budget) return true;
  const [lo, hi] = budget.split("-").map((x) => (x ? Number(x) : NaN));
  // lower bound inclusive, upper bound exclusive, so a ₹1 Cr home is in "₹1–2 Cr" and not also in "Under ₹1 Cr"
  return (Number.isNaN(lo) || lakh >= lo) && (Number.isNaN(hi) || lakh < hi);
}

export function matchingUnits(p: Project, f: Filters) {
  return p.units.filter((u) => {
    if (!inBudget(u.priceLakh, f.budget)) return false;
    if (f.kinds?.length) {
      const ok = f.kinds.some((k) => {
        const [kind, bhk] = k.split("-");
        // "villa" covers villas and duplexes; "townhouse" is the duplex homes
        const kindMatch = kind === "villa" ? u.kind === "villa" || u.kind === "duplex" : kind === "townhouse" ? u.kind === "duplex" : u.kind === (kind as UnitKind);
        return kindMatch && (!bhk || u.bhk === Number(bhk));
      });
      if (!ok) return false;
    }
    if (f.bhk?.length && !f.bhk.includes(u.bhk ?? -1)) return false;
    if (f.possession === "hot-deal" && !isHotDeal(u)) return false;
    return true;
  });
}

const KIND_WORDS: Record<string, string> = { flat: "flat flats apartment apartments", villa: "villa villas", duplex: "duplex town house townhouse", plot: "plot plots plotted land" };

function textMatch(p: Project, q?: string) {
  const words = q?.toLowerCase().replace(/bhk/g, " bhk ").split(/[^a-z0-9]+/).filter(Boolean);
  if (!words?.length) return true;
  const units = p.units.map((u) => `${KIND_WORDS[u.kind] ?? u.kind} ${u.bhk ? `${u.bhk} bhk` : ""}`).join(" ");
  const hay = ` ${[p.name, p.locality, cityName(p.city), cityName(p.city) === "Bangalore" ? "bengaluru" : "", p.builder, p.status, units].join(" ").toLowerCase()} `;
  return words.every((w) => hay.includes(w));
}

export function matches(p: Project, f: Filters) {
  if (!textMatch(p, f.q)) return false;
  if (f.city && p.city !== f.city) return false;
  if (f.builders?.length && !f.builders.includes(p.builder)) return false;
  if (f.locs?.length && !f.locs.includes(p.localitySlug)) return false;
  if (f.possession === "ready" && p.status !== "Ready to move") return false;
  if (f.possession === "under-construction" && p.status === "Ready to move") return false;
  if (f.possession === "new-launch" && p.status !== "New launch") return false;
  if (f.amenities?.length && !f.amenities.every((a) => p.amenities.includes(a))) return false;
  return matchingUnits(p, f).length > 0;
}
