/** The form a builder fills in for a property. Shared by the builder portal, the staff panel and the server. */

import { LOCALITIES, formatPrice, type CategorySlug, type Project, type UnitKind, type UnitType } from "./data";
import { LINKS, MAX_PHOTOS, embedUrl, type LinkKind } from "./media";

/** Typed values are kept as text, so a half-finished draft can be saved exactly as it is. */
export interface DraftUnit {
  /** the unit's address once it is live, before that a temporary id */
  id: string;
  label: string;
  kind: string;
  bhk: string;
  sqft: string;
  facing: string;
  floors: string;
  /** builder's price, in lakh */
  price: string;
  /** PropGuroo price in lakh, only when it is lower */
  deal: string;
  left: string;
  /** picture id */
  plan: string;
}
export interface DraftDoc {
  id: string;
  kind: string;
  name: string;
}
export interface Draft {
  name: string;
  area: string;
  status: string;
  possession: string;
  rera: string;
  land: string;
  total: string;
  highRise: boolean;
  approval: string;
  dealEnds: string;
  summary: string;
  amenities: string[];
  distances: { label: string; value: string }[];
  units: DraftUnit[];
  photos: string[];
  video: string;
  video3d: string;
  tour: string;
  docs: DraftDoc[];
}
export type State = "none" | "draft" | "review" | "returned";

export const STATUSES: Project["status"][] = ["Ready to move", "Under construction", "New launch"];
export const KINDS: Record<UnitKind, string> = { flat: "Flat", villa: "Villa", duplex: "Duplex", plot: "Plot" };
export const FACINGS = ["east", "west", "north", "south", "north-east"];
export const AMENITIES = ["Clubhouse", "Swimming pool", "Gym", "Children's play area", "Jogging track", "Landscaped gardens", "Tennis court", "Badminton court", "Co-working space", "Private pool", "EV charging", "24/7 security", "Gated entry", "Underground drainage"];
export const DOCS = ["RERA certificate", "Price sheet", "Approved plan", "Land survey", "Brochure", "Other"];
export const MAX_DOC_MB = 20;
export const MAX_UNITS = 100;
/** What the BDM looks at before admin approves. */
export const CHECKS: Record<string, string> = {
  rera: "The RERA number matches the Karnataka RERA site",
  price: "The prices match the builder's price sheet",
  documents: "The documents belong to this project and are readable",
  photos: "The photos are clear and show this project",
};
export const STEPS = ["Project", "Units", "Media", "Documents", "Submit"] as const;

export const emptyDraft = (name: string): Draft => ({
  name, area: "", status: "", possession: "", rera: "", land: "", total: "", highRise: false, approval: "", dealEnds: "", summary: "", amenities: [], distances: [], units: [], photos: [], video: "", video3d: "", tour: "", docs: [],
});
export const emptyUnit = (id: string): DraftUnit => ({ id, label: "", kind: "flat", bhk: "", sqft: "", facing: "", floors: "", price: "", deal: "", left: "", plan: "" });

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
/** A typed number, or NaN. "1,650" counts as 1650. */
export const num = (s: string) => (/^\d[\d,]*(\.\d+)?$/.test(s.trim()) ? Number(s.replace(/,/g, "")) : NaN);
const whole = (s: string, min: number, max: number) => Number.isInteger(num(s)) && num(s) >= min && num(s) <= max;
const between = (s: string, min: number, max: number) => num(s) >= min && num(s) <= max;
const isDay = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));
export const MEDIA_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const photoSrc = (id: string) => `/media/${id}.webp`;

/** Keeps only known fields of the right type and a sensible length. Anything can be sent to the server. */
export function cleanDraft(x: unknown): Draft {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").slice(0, max) : "");
  const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);
  const obj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const seen = new Set<string>();
  return {
    name: text(o.name, 80), area: text(o.area, 60), status: text(o.status, 20), possession: text(o.possession, 40), rera: text(o.rera, 80), land: text(o.land, 12), total: text(o.total, 8),
    highRise: o.highRise === true, approval: text(o.approval, 80), dealEnds: text(o.dealEnds, 10), summary: text(o.summary, 600),
    amenities: [...new Set(list(o.amenities, 30).map((a) => text(a, 40).trim()).filter(Boolean))],
    distances: list(o.distances, 6).map((d) => ({ label: text(obj(d).label, 50), value: text(obj(d).value, 8) })),
    units: list(o.units, MAX_UNITS).map(obj).filter((u) => {
      const id = text(u.id, 70);
      return /^[a-z0-9-]+$/.test(id) && !seen.has(id) && seen.add(id);
    }).map((u) => ({
      id: text(u.id, 70), label: text(u.label, 50), kind: text(u.kind, 10), bhk: text(u.bhk, 3), sqft: text(u.sqft, 10), facing: text(u.facing, 12), floors: text(u.floors, 20), price: text(u.price, 12), deal: text(u.deal, 12), left: text(u.left, 7), plan: MEDIA_ID.test(text(u.plan, 36)) ? text(u.plan, 36) : "",
    })),
    photos: [...new Set(list(o.photos, MAX_PHOTOS).map((p) => text(p, 36)).filter((p) => MEDIA_ID.test(p)))],
    video: text(o.video, 500), video3d: text(o.video3d, 500), tour: text(o.tour, 500),
    docs: list(o.docs, 20).map(obj).filter((d) => MEDIA_ID.test(text(d.id, 36))).map((d) => ({ id: text(d.id, 36), kind: DOCS.includes(text(d.kind, 30)) ? text(d.kind, 30) : "Other", name: text(d.name, 120) })),
  };
}

/** What still has to be fixed before the property can be sent. The keys are the same ones the reviewer writes reasons for. */
export function problems(d: Draft): Record<string, string> {
  const out: Record<string, string> = {};
  const need = (key: string, ok: boolean, say: string) => {
    if (!ok) out[key] ??= say;
  };
  const plots = d.units.some((u) => u.kind === "plot");
  need("name", slugify(d.name).length >= 3, "Enter the project name.");
  need("area", slugify(d.area).length >= 2, "Choose the area.");
  need("status", (STATUSES as string[]).includes(d.status), "Choose the status.");
  need("possession", d.possession.trim().length >= 3, "Enter when buyers get the keys, such as Dec 2028.");
  need("rera", d.rera.trim().length >= 8 && /\d/.test(d.rera) && /^[\w/. -]+$/.test(d.rera.trim()), "Enter the RERA number. A property cannot be listed without it.");
  need("land", between(d.land, 0.01, 10_000), "Enter the land size in acres.");
  need("total", whole(d.total, 1, 100_000), "Enter how many units the project has.");
  need("summary", d.summary.trim().length >= 40, "Describe the project in at least 40 letters.");
  need("amenities", d.amenities.length > 0, "Choose at least one amenity.");
  if (plots) need("approval", d.approval.trim().length >= 3, "Enter who approved the layout, such as BDA approved.");
  need("units", d.units.length > 0, "Add at least one unit type.");
  need("units", !plots || d.units.every((u) => u.kind === "plot"), "Plots and homes need separate listings.");
  const names = d.units.map((u) => slugify(u.label));
  let left = 0;
  let deal = false;
  d.units.forEach((u, i) => {
    const bad: string[] = [];
    if (!names[i]) bad.push("a name");
    else if (names.indexOf(names[i]) !== i) bad.push("a name no other unit has");
    if (!(u.kind in KINDS)) bad.push("a type");
    if (u.kind !== "plot" && !whole(u.bhk, 1, 10)) bad.push("the BHK");
    if (!whole(u.sqft, 100, 1_000_000)) bad.push("the size in sq ft");
    if (!between(u.price, 1, 100_000)) bad.push("the price in lakh");
    if (!whole(u.left, 0, 100_000)) bad.push("the units left");
    else left += num(u.left);
    if (u.deal.trim()) {
      deal = true;
      if (!(between(u.deal, 1, 100_000) && num(u.deal) < num(u.price))) bad.push("a PropGuroo price lower than your price, or none");
    }
    need(`units.${u.id}`, !bad.length, `Enter ${bad.join(", ")}.`);
  });
  if (whole(d.total, 1, 100_000) && left > num(d.total)) need("units", false, `The units left add up to ${left}, more than the ${num(d.total)} units in the project.`);
  if (deal) need("dealEnds", isDay(d.dealEnds), "Enter the last day of the PropGuroo price.");
  need("photos", d.photos.length > 0, "Add at least one photo.");
  for (const k of Object.keys(LINKS) as LinkKind[]) need(k, !d[k].trim() || !!embedUrl(k, d[k].trim()), `This link does not work here. Paste a ${LINKS[k].hint}.`);
  need("docs", d.docs.some((x) => x.kind === "RERA certificate"), "Upload the RERA certificate.");
  return out;
}

/** The step of the form that holds a field. */
export function stepOf(key: string): number {
  if (key === "units" || key === "dealEnds" || key.startsWith("units.")) return 1;
  if (key === "photos" || key in LINKS) return 2;
  return key === "docs" ? 3 : 0;
}

/** Every field with its value in words, for the reviewer and for the locked view. */
export function describe(d: Draft): { key: string; label: string; value: string }[] {
  const lakh = (s: string) => (Number.isNaN(num(s)) ? s : formatPrice(num(s)));
  const day = (s: string) => (isDay(s) ? new Date(`${s}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : s);
  const deal = d.units.some((u) => u.deal.trim());
  return [
    { key: "name", label: "Project name", value: d.name },
    { key: "area", label: "Area", value: d.area },
    { key: "status", label: "Status", value: d.status },
    { key: "possession", label: "Possession", value: d.possession },
    { key: "rera", label: "RERA number", value: d.rera },
    { key: "land", label: "Land", value: d.land && `${d.land} acres` },
    { key: "total", label: "Units in the project", value: d.total },
    { key: "highRise", label: "High-rise tower", value: d.highRise ? "Yes" : "No" },
    ...(d.approval ? [{ key: "approval", label: "Layout approval", value: d.approval }] : []),
    { key: "summary", label: "Description", value: d.summary },
    { key: "amenities", label: "Amenities", value: d.amenities.join(", ") },
    { key: "distances", label: "Nearby", value: d.distances.filter((x) => x.label && x.value).map((x) => `${x.label} ${x.value} km`).join(", ") },
    ...d.units.map((u) => ({
      key: `units.${u.id}`,
      label: u.label || "Unit",
      value: [KINDS[u.kind as UnitKind] ?? u.kind, u.kind !== "plot" && u.bhk && `${u.bhk} BHK`, u.sqft && `${u.sqft} sq ft`, u.facing && `${u.facing} facing`, u.floors && `floors ${u.floors}`, u.price && `price ${lakh(u.price)}`, u.deal && `PropGuroo price ${lakh(u.deal)}`, u.left && `${u.left} left`, u.plan ? "with floor plan" : "no floor plan"].filter(Boolean).join(", "),
    })),
    ...(deal ? [{ key: "dealEnds", label: "PropGuroo price ends", value: day(d.dealEnds) }] : []),
    { key: "photos", label: "Photos", value: `${d.photos.length}` },
    ...(Object.keys(LINKS) as LinkKind[]).map((k) => ({ key: k, label: LINKS[k].label, value: d[k] })),
    { key: "docs", label: "Documents", value: d.docs.map((x) => `${x.kind} (${x.name})`).join(", ") },
  ];
}
/** Changes the words above do not show: the same number of photos, but other ones. */
export const sameMedia = (a: Draft, b: Draft) => ({ photos: a.photos.join() === b.photos.join(), docs: a.docs.map((x) => x.id).join() === b.docs.map((x) => x.id).join(), plan: (id: string) => a.units.find((u) => u.id === id)?.plan === b.units.find((u) => u.id === id)?.plan });

/** The public property made from a form. `base` is what is live now, `own` the builder's company name. */
export function toProject(d: Draft, slug: string, own: string, base?: Project): Project {
  const area = d.area.trim();
  const used = new Set<string>();
  const units = d.units.map((u): UnitType => {
    const old = base?.units.find((x) => x.slug === u.id);
    let id = old?.slug ?? (slugify(u.label) || "unit");
    // A new unit must never take the address of another one, because old enquiries point to it.
    for (let n = 2; used.has(id) || (!old && base?.units.some((x) => x.slug === id)); n++) id = `${slugify(u.label)}-${n}`;
    used.add(id);
    const price = num(u.price) || 0;
    const deal = u.deal.trim() ? num(u.deal) : NaN;
    return {
      slug: id, label: u.label.trim() || "Unit", kind: (u.kind in KINDS ? u.kind : "flat") as UnitKind, sqft: num(u.sqft) || 0, priceLakh: deal < price ? deal : price,
      // Units left is changed on its own screen, so a form that was opened earlier must not undo it.
      unitsLeft: old?.unitsLeft ?? (num(u.left) || 0),
      ...(u.kind !== "plot" && { bhk: num(u.bhk) || 0 }), ...(FACINGS.includes(u.facing) && { facing: u.facing as UnitType["facing"] }), ...(u.floors.trim() && { floorRange: u.floors.trim() }),
      ...(deal < price && { builderPriceLakh: price }), ...(u.plan && { plan: photoSrc(u.plan) }), ...(old?.rooms && { rooms: old.rooms }),
    };
  });
  const has = (...k: UnitKind[]) => units.some((u) => k.includes(u.kind));
  const deals = units.some((u) => u.builderPriceLakh);
  const categories = ([["new-launch", d.status === "New launch"], ["hot-deals", deals], ["plots", has("plot")], ["flats", has("flat")], ["villas", has("villa", "duplex")], ["high-rises", d.highRise]] as [CategorySlug, boolean][]).filter(([, on]) => on).map(([c]) => c);
  const photos = d.photos.map(photoSrc);
  return {
    slug, name: d.name.trim(), builder: own, city: "bangalore", locality: area, localitySlug: LOCALITIES.find((l) => l.name.toLowerCase() === area.toLowerCase())?.slug ?? slugify(area), categories: categories.length ? categories : ["flats"],
    status: (STATUSES as string[]).includes(d.status) ? (d.status as Project["status"]) : "Under construction", possession: d.possession.trim(), rera: d.rera.trim(), landAcres: num(d.land) || 0, totalUnits: num(d.total) || 0,
    image: photos[0] ?? "plot", gallery: photos.length ? photos : ["plot"], amenities: d.amenities, distances: d.distances.filter((x) => x.label.trim() && x.value.trim()).map((x) => ({ label: x.label.trim(), value: `${x.value.trim()} km` })),
    units, summary: d.summary.trim(), ...(deals && isDay(d.dealEnds) && { hotDealEndsAt: `${d.dealEnds}T23:59:59+05:30` }), ...(d.approval.trim() && { approval: d.approval.trim() }),
  };
}

/** The form for a property that is already on the site. Text in [brackets] is a placeholder, so it is left out. */
export function fromProject(p: Project): Draft {
  const real = (s: string | undefined) => (s && !/[[\]]/.test(s) ? s : "");
  return {
    ...emptyDraft(p.name), area: p.locality, status: p.status, possession: real(p.possession), rera: real(p.rera), land: String(p.landAcres), total: String(p.totalUnits), highRise: p.categories.includes("high-rises"), approval: real(p.approval),
    dealEnds: p.hotDealEndsAt?.slice(0, 10) ?? "", summary: p.summary, amenities: p.amenities, distances: p.distances.map((x) => ({ label: x.label, value: real(x.value).replace(/ km$/, "") })).filter((x) => x.value),
    units: p.units.map((u) => ({
      id: u.slug, label: u.label, kind: u.kind, bhk: u.bhk ? String(u.bhk) : "", sqft: String(u.sqft), facing: u.facing ?? "", floors: u.floorRange ?? "", price: String(u.builderPriceLakh ?? u.priceLakh), deal: u.builderPriceLakh ? String(u.priceLakh) : "", left: String(u.unitsLeft), plan: u.plan?.match(/[0-9a-f-]{36}/)?.[0] ?? "",
    })),
  };
}
