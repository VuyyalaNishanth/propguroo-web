/**
 * SAMPLE DATA — mirrors the sample website screens (12 Dec 2026).
 * Every builder is "Sample builder"; prices, RERA numbers and distances are placeholders.
 * In production this comes from Payload CMS (Builders → Projects → Unit types → Hot Deals).
 * Values in [brackets] are deliberately unfilled until Bhargav / the BDM confirms them.
 */

export type CategorySlug = "new-launch" | "hot-deals" | "plots" | "flats" | "villas" | "high-rises";

export interface Category {
  slug: CategorySlug | "commercial";
  label: string;
  short: string;
  icon: "star" | "flame" | "plot" | "flat" | "villa" | "tower" | "briefcase";
  blurb: string;
  comingSoon?: boolean;
}

export const CATEGORIES: Category[] = [
  { slug: "new-launch", label: "New Launch", short: "New Launch", icon: "star", blurb: "New RERA-registered launches from Bangalore's leading builders." },
  { slug: "hot-deals", label: "Hot Deals", short: "Hot Deals", icon: "flame", blurb: "Ready homes in completed projects, 5–10% below market." },
  { slug: "plots", label: "Plotted sites", short: "Plotted sites", icon: "plot", blurb: "Approved layouts only, with approval and land conversion checked." },
  { slug: "flats", label: "Flats and apartments", short: "Flats", icon: "flat", blurb: "2, 3 and 4 BHK apartments in gated builder communities." },
  { slug: "villas", label: "Villas and duplexes", short: "Villas", icon: "villa", blurb: "Independent villas and duplex homes with private gardens." },
  { slug: "high-rises", label: "High-rises", short: "High-rises", icon: "tower", blurb: "Tall towers with skyline views and full clubhouse amenities." },
  { slug: "commercial", label: "Commercial", short: "Commercial", icon: "briefcase", blurb: "Offices, retail shops and commercial plots.", comingSoon: true },
];

export const LISTING_CATEGORIES = CATEGORIES.filter((c) => !c.comingSoon) as (Category & { slug: CategorySlug })[];

export type UnitKind = "flat" | "villa" | "duplex" | "plot";

export interface Room {
  id: string;
  label: string;
  image: string;
  /** Bearing (deg, 0 = north) the photo was taken facing. */
  bearing: number;
  /** Position on the mini floor plan, 0–100. */
  plan: { x: number; y: number };
  size?: string;
}

export interface UnitType {
  slug: string;
  label: string;
  kind: UnitKind;
  bhk?: number;
  sqft: number;
  facing?: "east" | "west" | "north" | "south" | "north-east";
  floorRange?: string;
  /** Builder list price, in lakh. */
  builderPriceLakh?: number;
  /** PropGuroo price, in lakh. Equal to builder price when there is no Hot Deal. */
  priceLakh: number;
  unitsLeft: number;
  rooms?: Room[];
  /** address of the floor plan picture */
  plan?: string;
}

export interface Project {
  slug: string;
  name: string;
  builder: string;
  /** city slug from CITIES (every sample listing is in Bangalore) */
  city: string;
  locality: string;
  localitySlug: string;
  categories: CategorySlug[];
  status: "Ready to move" | "Under construction" | "New launch";
  possession: string;
  rera: string;
  landAcres: number;
  totalUnits: number;
  image: string;
  gallery: string[];
  amenities: string[];
  distances: { label: string; value: string }[];
  units: UnitType[];
  hotDealEndsAt?: string;
  approval?: string;
  summary: string;
  /** set when PropGuroo approved the builder's listing */
  verifiedAt?: string;
}

const RERA = "PRM/KA/RERA/[NUMBER]";
const DIST = (a: string) => [
  { label: a, value: "[X] km" },
  { label: "Nearest metro", value: "[X] km" },
  { label: "Airport", value: "[X] km" },
];
const HOT_DEAL_END = "2027-01-31T23:59:59+05:30";

const CEMENT_PARK_ROOMS: Room[] = [
  { id: "hall", label: "Hall", image: "/images/hall-gallery.jpg", bearing: 90, plan: { x: 28, y: 30 }, size: "18 × 13 ft" },
  { id: "living", label: "Living & dining", image: "/images/living-wood.jpg", bearing: 45, plan: { x: 62, y: 28 }, size: "21 × 12 ft" },
  { id: "bed1", label: "Bedroom 1", image: "/images/bedroom.jpg", bearing: 180, plan: { x: 20, y: 74 }, size: "14 × 12 ft" },
  { id: "bed2", label: "Bedroom 2", image: "/images/living-plants.jpg", bearing: 270, plan: { x: 50, y: 74 }, size: "12 × 11 ft" },
  { id: "bath", label: "Bathroom", image: "/images/bathroom.jpg", bearing: 0, plan: { x: 78, y: 74 }, size: "8 × 6 ft" },
  { id: "balcony", label: "Balcony", image: "/images/balcony-pool.jpg", bearing: 90, plan: { x: 88, y: 30 }, size: "12 × 5 ft" },
];

const SAMPLES: Project[] = [
  {
    slug: "cement-park-residences",
    name: "Cement Park Residences",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Whitefield",
    localitySlug: "whitefield",
    categories: ["hot-deals", "flats"],
    status: "Ready to move",
    possession: "Ready now",
    rera: RERA,
    landAcres: 5.2,
    totalUnits: 320,
    image: "/images/cement-park.jpg",
    gallery: ["/images/cement-park.jpg", "/images/living-wood.jpg", "/images/hall-gallery.jpg", "/images/bedroom.jpg", "/images/bathroom.jpg"],
    amenities: ["Clubhouse", "Swimming pool", "Gym", "Children's play area", "Jogging track", "EV charging", "24/7 security"],
    distances: DIST("ITPL tech park"),
    hotDealEndsAt: HOT_DEAL_END,
    summary: "Completed towers in Whitefield with a handful of unsold 2 and 3 BHK homes, negotiated below the builder's list price.",
    units: [
      { slug: "2-bhk-east", label: "2 BHK, east", kind: "flat", bhk: 2, sqft: 1180, facing: "east", floorRange: "3–9", builderPriceLakh: 129, priceLakh: 119, unitsLeft: 1 },
      { slug: "3-bhk-east", label: "3 BHK, east", kind: "flat", bhk: 3, sqft: 1650, facing: "east", floorRange: "5–14", builderPriceLakh: 180, priceLakh: 166, unitsLeft: 6, rooms: CEMENT_PARK_ROOMS },
      { slug: "3-bhk-north", label: "3 BHK, north", kind: "flat", bhk: 3, sqft: 1620, facing: "north", floorRange: "2–11", builderPriceLakh: 174, priceLakh: 161, unitsLeft: 1 },
    ],
  },
  {
    slug: "terra-grove-villas",
    name: "Terra Grove Villas",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Sarjapur Road",
    localitySlug: "sarjapur-road",
    categories: ["hot-deals", "villas"],
    status: "Ready to move",
    possession: "Ready now",
    rera: RERA,
    landAcres: 14,
    totalUnits: 96,
    image: "/images/terra-grove.jpg",
    gallery: ["/images/terra-grove.jpg", "/images/villa-terrace.jpg", "/images/balcony-pool.jpg", "/images/living-bright.jpg", "/images/bedroom.jpg"],
    amenities: ["Private pool", "Clubhouse", "Landscaped gardens", "Tennis court", "EV charging", "24/7 security"],
    distances: DIST("Wipro corporate office"),
    hotDealEndsAt: HOT_DEAL_END,
    summary: "Gated villa community off Sarjapur Road. Two finished 4 BHK villas left, each with a private pool.",
    units: [
      { slug: "4-bhk-villa", label: "4 BHK villa", kind: "villa", bhk: 4, sqft: 3800, facing: "east", builderPriceLakh: 1200, priceLakh: 1080, unitsLeft: 2 },
    ],
  },
  {
    slug: "sandstone-duplex-homes",
    name: "Sandstone Duplex Homes",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Devanahalli",
    localitySlug: "devanahalli",
    categories: ["hot-deals", "villas"],
    status: "Ready to move",
    possession: "Ready now",
    rera: RERA,
    landAcres: 8.5,
    totalUnits: 64,
    image: "/images/sandstone.jpg",
    gallery: ["/images/sandstone.jpg", "/images/duplex-wood.jpg", "/images/living-plants.jpg", "/images/bedroom.jpg"],
    amenities: ["Clubhouse", "Gym", "Children's play area", "Landscaped gardens", "24/7 security"],
    distances: DIST("Aerospace park"),
    hotDealEndsAt: HOT_DEAL_END,
    summary: "Duplex homes near the airport, finished and ready to move. One 4 BHK duplex left at the Hot Deal price.",
    units: [
      { slug: "4-bhk-duplex", label: "4 BHK duplex", kind: "duplex", bhk: 4, sqft: 3200, facing: "north-east", builderPriceLakh: 600, priceLakh: 552, unitsLeft: 1 },
    ],
  },
  {
    slug: "ochre-heights",
    name: "Ochre Heights",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Hebbal",
    localitySlug: "hebbal",
    categories: ["new-launch", "high-rises", "flats"],
    status: "New launch",
    possession: "Dec 2029",
    rera: RERA,
    landAcres: 6.8,
    totalUnits: 540,
    image: "/images/highrise.jpg",
    gallery: ["/images/highrise.jpg", "/images/living-bright.jpg", "/images/living-wood.jpg", "/images/bedroom.jpg"],
    amenities: ["Sky lounge", "Infinity pool", "Gym", "Co-working space", "Children's play area", "EV charging", "24/7 security"],
    distances: DIST("Manyata tech park"),
    summary: "Twin towers near the Hebbal lake front, with lake-facing 3 BHK homes on the upper floors.",
    units: [
      { slug: "2-bhk", label: "2 BHK", kind: "flat", bhk: 2, sqft: 1260, facing: "east", floorRange: "4–28", priceLakh: 135, unitsLeft: 120 },
      { slug: "3-bhk-lake", label: "3 BHK, lake view", kind: "flat", bhk: 3, sqft: 1820, facing: "north", floorRange: "18–36", priceLakh: 210, unitsLeft: 64 },
    ],
  },
  {
    slug: "clay-lane-apartments",
    name: "Clay Lane Apartments",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Electronic City",
    localitySlug: "electronic-city",
    categories: ["new-launch", "flats"],
    status: "New launch",
    possession: "Jun 2029",
    rera: RERA,
    landAcres: 4.1,
    totalUnits: 280,
    image: "/images/apartments-brick.jpg",
    gallery: ["/images/apartments-brick.jpg", "/images/living-plants.jpg", "/images/bathroom.jpg"],
    amenities: ["Clubhouse", "Swimming pool", "Gym", "Jogging track", "24/7 security"],
    distances: DIST("Electronic City phase 1"),
    summary: "Mid-rise brick-finish apartments a short drive from Electronic City phase 1.",
    units: [
      { slug: "2-bhk", label: "2 BHK", kind: "flat", bhk: 2, sqft: 1140, facing: "east", floorRange: "1–12", priceLakh: 104, unitsLeft: 88 },
      { slug: "3-bhk", label: "3 BHK", kind: "flat", bhk: 3, sqft: 1490, facing: "west", floorRange: "1–12", priceLakh: 138, unitsLeft: 52 },
    ],
  },
  {
    slug: "riverstone-towers",
    name: "Riverstone Towers",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Whitefield",
    localitySlug: "whitefield",
    categories: ["high-rises", "flats"],
    status: "Under construction",
    possession: "Mar 2028",
    rera: RERA,
    landAcres: 7.4,
    totalUnits: 610,
    image: "/images/apartments-blue.jpg",
    gallery: ["/images/apartments-blue.jpg", "/images/living-wood.jpg", "/images/hall-gallery.jpg"],
    amenities: ["Clubhouse", "Swimming pool", "Gym", "Badminton court", "EV charging", "24/7 security"],
    distances: DIST("ITPL tech park"),
    summary: "Blue-grey towers on the Whitefield main road, with 3 and 4 BHK homes on high floors.",
    units: [
      { slug: "3-bhk", label: "3 BHK", kind: "flat", bhk: 3, sqft: 1710, facing: "east", floorRange: "6–30", priceLakh: 189, unitsLeft: 74 },
      { slug: "4-bhk", label: "4 BHK", kind: "flat", bhk: 4, sqft: 2380, facing: "north-east", floorRange: "20–32", priceLakh: 268, unitsLeft: 18 },
    ],
  },
  {
    slug: "monsoon-bay-villas",
    name: "Monsoon Bay Villas",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Hennur",
    localitySlug: "hennur",
    categories: ["new-launch", "villas"],
    status: "New launch",
    possession: "Sep 2028",
    rera: RERA,
    landAcres: 22,
    totalUnits: 120,
    image: "/images/villa-pool.jpg",
    gallery: ["/images/villa-pool.jpg", "/images/balcony-pool.jpg", "/images/living-bright.jpg", "/images/bedroom.jpg"],
    amenities: ["Private pool", "Clubhouse", "Landscaped gardens", "Spa", "EV charging", "24/7 security"],
    distances: DIST("Manyata tech park"),
    summary: "Contemporary pool villas on large plots off Hennur Road.",
    units: [
      { slug: "4-bhk-villa", label: "4 BHK villa", kind: "villa", bhk: 4, sqft: 4200, facing: "east", priceLakh: 1050, unitsLeft: 22 },
      { slug: "5-bhk-villa", label: "5 BHK villa", kind: "villa", bhk: 5, sqft: 5400, facing: "north", priceLakh: 1320, unitsLeft: 9 },
    ],
  },
  {
    slug: "banyan-acres-plots",
    name: "Banyan Acres",
    builder: "Sample builder",
    city: "bangalore",
    locality: "Devanahalli",
    localitySlug: "devanahalli",
    categories: ["new-launch", "plots"],
    status: "New launch",
    possession: "Ready for registration",
    rera: RERA,
    landAcres: 30,
    totalUnits: 410,
    image: "plot",
    gallery: ["plot"],
    amenities: ["Clubhouse", "Avenue trees", "Underground drainage", "Children's play area", "Gated entry"],
    distances: DIST("Aerospace park"),
    approval: "[Approval authority] approved",
    summary: "A gated plotted layout near the airport, with roads, drains and power lines already laid.",
    units: [
      { slug: "1200-sqft", label: "30 × 40 plot", kind: "plot", sqft: 1200, facing: "east", priceLakh: 48, unitsLeft: 96 },
      { slug: "2400-sqft", label: "40 × 60 plot", kind: "plot", sqft: 2400, facing: "north", priceLakh: 96, unitsLeft: 40 },
    ],
  },
];

/**
 * Every property on the site: the samples above plus the builders' approved listings from the database.
 * The array is filled in place and shared through globalThis, because Next loads this file several times in one
 * process (pages, components, middleware). On the server lib/server/listings.ts fills it; in the browser
 * components/layout/LiveListings.tsx does, before anything else renders. So read it while rendering, never once
 * when a file loads.
 */
export interface Live {
  list: Project[];
  /** built-in or approved properties that admin took down */
  down: string[];
}
const g = globalThis as unknown as { __pgProjects?: Project[]; __pgLive?: Live; __pgKnown?: Map<string, Known> };
export const PROJECTS: Project[] = (g.__pgProjects ??= []);
function arrange() {
  const { list, down } = g.__pgLive ?? { list: [], down: [] };
  const own = new Map(list.map((p) => [p.slug, p]));
  PROJECTS.splice(0, PROJECTS.length, ...list.filter((p) => !sample(p.slug)), ...SAMPLES.filter((p) => !down.includes(p.slug)).map((p) => own.get(p.slug) ?? p));
}
export const sample = (slug: string) => SAMPLES.find((p) => p.slug === slug);
export function showListings(live: Live) {
  if (g.__pgLive === live) return;
  g.__pgLive = live;
  arrange();
}
export const liveListings = (): Live => g.__pgLive ?? { list: [], down: [] };
arrange();

/** Server only: names for the staff and builder screens, which also show drafts and properties that were taken down. */
export type Known = Pick<Project, "name" | "locality" | "builder" | "units" | "rera" | "status" | "possession">;
export const rememberListings = (all: Map<string, Known>) => void (g.__pgKnown = all);
export const knownProject = (slug: string): Known | undefined => getProject(slug) ?? g.__pgKnown?.get(slug) ?? sample(slug);

/**
 * Cities for the location toggle in the header. Bangalore is the pilot; the rest are listed
 * as "coming soon" so buyers can ask to be told when we open there.
 */
export interface City {
  slug: string;
  name: string;
  live: boolean;
}
export const CITIES: City[] = [
  { slug: "bangalore", name: "Bangalore", live: true },
  { slug: "mysuru", name: "Mysuru", live: false },
  { slug: "mangaluru", name: "Mangaluru", live: false },
  { slug: "hubballi", name: "Hubballi", live: false },
  { slug: "hyderabad", name: "Hyderabad", live: false },
  { slug: "chennai", name: "Chennai", live: false },
  { slug: "pune", name: "Pune", live: false },
  { slug: "mumbai", name: "Mumbai", live: false },
];
export const DEFAULT_CITY = "bangalore";
export const cityName = (slug?: string) => CITIES.find((c) => c.slug === slug)?.name ?? "Bangalore";

export const LOCALITIES = [
  { city: "bangalore", slug: "whitefield", name: "Whitefield", note: "IT corridor, metro" },
  { city: "bangalore", slug: "sarjapur-road", name: "Sarjapur Road", note: "Villas, schools" },
  { city: "bangalore", slug: "devanahalli", name: "Devanahalli", note: "Airport, plots" },
  { city: "bangalore", slug: "hebbal", name: "Hebbal", note: "Lake, Manyata" },
  { city: "bangalore", slug: "electronic-city", name: "Electronic City", note: "IT parks" },
  { city: "bangalore", slug: "hennur", name: "Hennur", note: "Villas, ORR" },
];

export interface Service {
  slug: string;
  title: string;
  short: string;
  does: string;
  steps: string[];
  needs: string[];
  /** a clickable package on /services (big card with picture, tag and what's included) */
  pkg?: {
    tag: string;
    image: string;
    includes: string[];
  };
}

/** From the PRD services table. Document lists to be confirmed by the panel lawyer before launch. */
export const SERVICES: Service[] = [
  {
    slug: "new-purchase",
    title: "New purchase",
    short: "From shortlist and site visit to a negotiated price, registration and keys.",
    does: "We shortlist homes that fit your brief, come with you on site visits, negotiate the price with the builder, and manage booking, agreement, loan, registration and handover.",
    steps: ["Shortlist", "Site visit", "Negotiate", "Book (token)", "Sale agreement", "Loan disbursal", "Registration", "Keys"],
    needs: ["PAN", "Aadhaar", "Address proof", "Photos", "Income proof for loan", "Booking cheque"],
  },
  {
    slug: "resale",
    title: "Resale",
    short: "Resale homes in builder projects, with title and dues checked.",
    does: "Resale homes in established builder projects. We check the title, the asking price and any pending dues, then negotiate with the owner on your behalf.",
    steps: ["Shortlist", "Site visit", "Title and dues check", "Agreement to sell", "Loan", "Sale deed", "Khata transfer"],
    needs: ["PAN, Aadhaar, address proof", "Seller's mother deed chain", "EC", "Khata", "Tax paid receipts", "Society NOC"],
  },
  {
    slug: "plot-purchase",
    title: "Plot purchase",
    short: "Approved layouts only, with approval and conversion checked.",
    does: "Plots in approved layouts only. We check the layout approval and land conversion before you pay anything.",
    steps: ["Shortlist", "Site visit with boundary check", "Approval check", "Agreement", "Registration", "Khata"],
    needs: ["KYC", "Layout approval", "DC conversion", "EC for 15 to 30 years", "Survey sketch"],
  },
  {
    slug: "interiors",
    title: "Interiors",
    short: "Design and fit-out for your new home, flat 15% off for PropGuroo buyers.",
    does: "Bought a home without interiors? Our vetted design studios do the full fit-out at better than market price, and every PropGuroo buyer gets a flat 15% off the service. Start in our 3D maker, or tell us what you need.",
    steps: ["Pick rooms and style", "Site measurement", "3D design", "Quote with 15% off", "Execution", "Handover"],
    needs: ["Floor plan or flat number", "Rough budget", "Possession date"],
    pkg: {
      tag: "Flat 15% off",
      image: "/images/living-wood.jpg",
      includes: ["Make it yourself in the PropGuroo 3D maker", "Modular kitchen, wardrobes, false ceiling, lighting", "Vetted studios, one point of contact"],
    },
  },
  {
    slug: "home-loan",
    title: "Home loan",
    short: "We check which lenders will fund your home and handle the process for you.",
    does: "As your loan facilitator, we check your eligibility, find out which lenders are available for the home you want to buy, compare their offers and handle the paperwork through to disbursal.",
    steps: ["Enquiry", "Eligibility check", "Lender availability for your property", "Offers compared", "Documents and sanction", "Disbursal"],
    needs: ["Salary slips or ITR (2 years)", "Bank statements (6 months)", "PAN and Aadhaar", "Property documents (we collect these from the builder)"],
    pkg: {
      tag: "Loan facilitator",
      image: "/images/hall-gallery.jpg",
      includes: ["Eligibility and lender availability check", "Offers from several lenders compared", "Paperwork handled until disbursal"],
    },
  },
  {
    slug: "consultation",
    title: "Property consultation",
    short: "Which property to buy, and why. An honest shortlist from a buyer-only advisor.",
    does: "Not sure what to buy? A PropGuroo advisor looks at your budget, family, commute and goals (self-use or investment), then tells you which properties fit and why, with the trade-offs laid out plainly.",
    steps: ["Tell us your brief", "Advisor call", "Shortlist with reasons", "Side-by-side comparison", "Site visits", "Decision"],
    needs: ["Budget range", "Preferred areas or office location", "Self-use or investment"],
    pkg: {
      tag: "Buyer-only advice",
      image: "/images/living-bright.jpg",
      includes: ["Shortlist of homes that fit your brief", "Why each one, and what to watch out for", "Price, area and builder comparison"],
    },
  },
  {
    slug: "legal-check",
    title: "Legal support and document verification",
    short: "A property lawyer verifies the title and documents before you pay.",
    does: "A property lawyer verifies the title, approvals and every document for the home you want to buy, reviews your agreement before you sign, and explains the findings in plain language.",
    steps: ["Share documents", "Title and approvals check", "Agreement review", "Written report", "Registration support"],
    needs: ["Sale deed and mother deed chain", "Encumbrance certificate (EC)", "Khata and tax receipts", "Approved plan and RERA certificate", "Draft sale agreement"],
    pkg: {
      tag: "Lawyer verified",
      image: "/images/bedroom.jpg",
      includes: ["Title and approvals verified", "Agreement reviewed before you sign", "Plain-language written report"],
    },
  },
];

/**
 * Lender name labels on the home loan page, for showcase only (Bhargav, 17 Dec 2026).
 * Text labels in our own type, not the banks' logos. Confirm tie-ups before using them in ads.
 */
export const LENDERS = [
  { name: "SBI", color: "#1f5aa6" },
  { name: "HDFC Bank", color: "#0b3f8c" },
  { name: "ICICI Bank", color: "#ad1e23" },
  { name: "Axis Bank", color: "#8a1d4a" },
  { name: "Kotak Mahindra Bank", color: "#c8102e" },
  { name: "Bank of Baroda", color: "#e35205" },
  { name: "LIC Housing Finance", color: "#1b4f9c" },
  { name: "Bajaj Housing Finance", color: "#005baa" },
];

export const SITE = {
  reraAgentNo: "[YOUR RERA NUMBER]",
  /** WhatsApp business number, digits only with country code. Empty until the BSP is picked. */
  whatsapp: "",
  /** help desk (17 Dec 2026) */
  phone: "7816029870",
  phoneDisplay: "78160 29870",
  email: "helpguroo@propguroo.com",
  office: "[Office address], Bangalore",
};

/* ---------- helpers ---------- */

export function getProject(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

export function projectsIn(category: CategorySlug) {
  return PROJECTS.filter((p) => p.categories.includes(category));
}

export function isHotDeal(u: UnitType) {
  return !!u.builderPriceLakh && u.builderPriceLakh > u.priceLakh;
}

/** The unit a card or deal box leads with: the biggest saving if any Hot Deal, else the cheapest. Sold-out units come last. */
export function leadUnit(p: Project): UnitType {
  const open = p.units.filter((u) => u.unitsLeft > 0);
  const units = open.length ? open : p.units;
  const deals = units.filter(isHotDeal);
  if (deals.length) return [...deals].sort((a, b) => b.builderPriceLakh! - b.priceLakh - (a.builderPriceLakh! - a.priceLakh))[0];
  return [...units].sort((a, b) => a.priceLakh - b.priceLakh)[0];
}

export function priceRange(p: Project) {
  const prices = p.units.map((u) => u.priceLakh);
  return [Math.min(...prices), Math.max(...prices)] as const;
}

export function unitsLeft(p: Project) {
  return p.units.reduce((n, u) => n + u.unitsLeft, 0);
}

export function hasWalkthrough(p: Project) {
  return p.units.some((u) => u.rooms?.length);
}

/**
 * ₹ formatting in Indian notation, matching the sample screens:
 * 48 → "₹48 L", 166 → "₹1.66 Cr", 180 → "₹1.80 Cr", 1080 → "₹10.8 Cr", 600 → "₹6 Cr".
 * `trim` drops trailing zeros (used for savings: 120 → "₹1.2 Cr").
 */
export function formatPrice(lakh: number, { trim = false } = {}): string {
  if (lakh < 100) return `₹${Math.round(lakh * 10) / 10} L`;
  const cr = lakh / 100;
  if (Number.isInteger(cr)) return `₹${cr} Cr`;
  const fixed = cr >= 10 || trim ? String(parseFloat(cr.toFixed(2))) : cr.toFixed(2);
  return `₹${fixed} Cr`;
}

export function saving(u: UnitType) {
  if (!isHotDeal(u)) return null;
  const lakh = u.builderPriceLakh! - u.priceLakh;
  return { lakh, pct: Math.round((lakh / u.builderPriceLakh!) * 1000) / 10 };
}

export function sqft(n: number) {
  return `${n.toLocaleString("en-IN")} sq ft`;
}

export function unitSummary(u: UnitType) {
  const kind = { flat: "flat", villa: "villa", duplex: "duplex", plot: "plot" }[u.kind];
  return u.kind === "plot" ? `${sqft(u.sqft)} plot` : `${u.bhk} BHK ${kind} · ${sqft(u.sqft)}`;
}
