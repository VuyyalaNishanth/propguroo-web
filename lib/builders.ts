import { PROJECTS } from "./data";

/**
 * Builders shown on /builders (skyline + globe).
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
  since: string;
  hq: string;
  delivered: string;
  ongoing: string;
  /** true = empty slot, shown as "Coming soon" */
  soon?: boolean;
}

export const BUILDERS: Builder[] = [
  { slug: "brigade", name: "Brigade", mono: "BG", tone: "#2B2A28", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "soon-1", name: "Coming soon", mono: "+", tone: "#D8C3A5", since: "", hq: "", delivered: "", ongoing: "", soon: true },
  { slug: "sattva", name: "Sattva", mono: "SA", tone: "#6F8462", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "soon-2", name: "Coming soon", mono: "+", tone: "#D8C3A5", since: "", hq: "", delivered: "", ongoing: "", soon: true },
  { slug: "brik-boly", name: "Brik & Boly", mono: "BB", tone: "#7A5C43", since: "[Year]", hq: "[City]", delivered: "[N]", ongoing: "[N]" },
  { slug: "soon-3", name: "Coming soon", mono: "+", tone: "#D8C3A5", since: "", hq: "", delivered: "", ongoing: "", soon: true },
];

/** live projects we list for this builder (matched on the project's builder name) */
export const liveProjects = (b: Builder) => PROJECTS.filter((p) => p.builder.toLowerCase() === b.name.toLowerCase());
