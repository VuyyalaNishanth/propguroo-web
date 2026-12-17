import { PROJECTS } from "./data";

/**
 * Builders shown on /builders (skyline that bends into the spin wheel) and /builders/[slug].
 * Names as asked by the team; partnership must be confirmed by Bhargav before going public.
 * Every detail in [brackets] is a placeholder: fill from the builder's own profile, never guess.
 */
export interface Builder {
  slug: string;
  name: string;
  /** two-letter monogram for the badge */
  mono: string;
  /** badge accent, from the site palette (not the builder's brand colours) */
  tone: string;
  /** how this builder's towers are drawn on the wheel (stylised, not their real buildings) */
  style: BuildingStyle;
  since: string;
  hq: string;
  delivered: string;
  ongoing: string;
  /** true = empty slot, shown as "Coming soon" */
  soon?: boolean;
}

export type BuildingStyle = "stripes" | "grid" | "pods" | "zigzag" | "bands";

/** Order = clockwise round the /builders wheel from the top (Bhargav's sketch, 16 Dec 2026). */
export const BUILDERS: Builder[] = [
  { slug: "brigade", name: "Brigade", mono: "BG", tone: "#2B2A28", style: "stripes", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "sobha", name: "Sobha", mono: "SB", tone: "#A57B45", style: "grid", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "brik-boly", name: "Brik & Boly", mono: "BB", tone: "#7A5C43", style: "pods", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "sattva", name: "Sattva", mono: "SA", tone: "#6F8462", style: "zigzag", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "prestige", name: "Prestige", mono: "PR", tone: "#0E182A", style: "bands", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
];

export const getBuilder = (slug: string) => BUILDERS.find((b) => b.slug === slug);

/** live projects we list for this builder (matched on the project's builder name) */
export const liveProjects = (b: Builder) => PROJECTS.filter((p) => p.builder.toLowerCase() === b.name.toLowerCase());
