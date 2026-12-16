import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryBar from "@/components/property/CategoryBar";
import CategoryHero from "@/components/property/CategoryHero";
import Listing from "@/components/property/Listing";
import { LISTING_CATEGORIES, projectsIn, type CategorySlug } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return LISTING_CATEGORIES.map((c) => ({ category: c.slug }));
}

/** header photo per category (sample photos, see public/images/CREDITS.md); categories without one keep the plain band */
const HEADER_BG: Partial<Record<string, { src?: string; art?: "plots"; pos?: string; eyebrow: string; title: string; accent?: string; accentClass?: string; blurb: string; facts: string[] }>> = {
  "new-launch": {
    src: "/images/sandstone.jpg",
    pos: "center 55%",
    eyebrow: "Now launching in Bangalore",
    title: "New launches,",
    accent: "first in line.",
    blurb: "Fresh RERA-registered projects from Karnataka's top builders, at launch prices.",
    facts: ["RERA-registered only", "Launch-phase prices", "Site visits arranged by us"],
  },
  "hot-deals": {
    src: "/images/apartments-brick.jpg",
    pos: "center 40%",
    eyebrow: "Hot Deals · ends 31 Jan",
    title: "Ready homes,",
    accent: "below market.",
    accentClass: "text-[#eaa47f]",
    blurb: "Unsold homes in completed projects, negotiated 5 to 10% below market. Move in sooner, pay less.",
    facts: ["Ready to move in", "5 to 10% below market", "Builder price, our price and your saving shown"],
  },
  plots: {
    art: "plots",
    eyebrow: "Plotted sites",
    title: "Your land,",
    accent: "your way.",
    blurb: "Plots in approved layouts only. Approval and land conversion checked before you pay.",
    facts: ["Approved layouts only", "Conversion checked", "Boundary walk on site"],
  },
  flats: {
    src: "/images/cement-park.jpg",
    pos: "center 35%",
    eyebrow: "Flats and apartments",
    title: "Homes in",
    accent: "gated communities.",
    blurb: "2, 3 and 4 BHK apartments from established builders, with clubhouse living.",
    facts: ["2 to 4 BHK", "Gated communities", "RERA-registered only"],
  },
  villas: {
    src: "/images/villa-terrace.jpg",
    pos: "center 45%",
    eyebrow: "Villas and duplexes",
    title: "Room to grow,",
    accent: "a garden to match.",
    blurb: "Independent villas and duplex homes with private gardens.",
    facts: ["Private gardens", "Villas and duplexes", "RERA-registered only"],
  },
  "high-rises": {
    src: "/images/highrise.jpg",
    pos: "center 30%",
    eyebrow: "High-rises",
    title: "Live higher,",
    accent: "see further.",
    blurb: "Tall towers with skyline views and full clubhouse amenities.",
    facts: ["Skyline views", "Full clubhouse", "RERA-registered only"],
  },
};

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = (await params).category;
  const c = LISTING_CATEGORIES.find((x) => x.slug === key);
  return c ? { title: `${c.label} in Bangalore`, description: c.blurb } : {};
}

/** 5. Category listing — one template for New Launch, Hot Deals, Plotted sites, Flats, Villas, High-rises. */
export default async function CategoryPage({ params }: Props) {
  const slug = (await params).category as CategorySlug;
  const c = LISTING_CATEGORIES.find((x) => x.slug === slug);
  if (!c) notFound();
  const hot = slug === "hot-deals";
  const bg = HEADER_BG[slug];

  if (bg)
    return (
      <>
        <CategoryHero slug={slug} {...bg} />
        <div className="relative z-10 mx-auto max-w-[1200px] px-5 pb-20 pt-8 md:px-8 md:pt-10">
          <Listing projects={projectsIn(slug)} showSaving={hot} plots={slug === "plots"} />
        </div>
      </>
    );

  return (
    <>
      <section className={`relative isolate overflow-hidden ${hot ? "bg-charcoal text-limewash" : "bg-sand-soft"} pb-24 pt-12 md:pt-16`}>
        <div className="mx-auto max-w-[1200px] px-5 md:px-8">
          <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${hot ? "text-sand" : "text-terracotta"}`}>{hot ? "Hot Deals · ends 31 Jan" : "Explore"}</p>
          <h1 className="mt-3 font-serif text-[40px] leading-tight md:text-[56px]">{c.label}</h1>
          <p className={`mt-3 max-w-[560px] text-[17px] ${hot ? "text-limewash/85" : "text-charcoal/75"}`}>{c.blurb}</p>
          {hot && <p className="mt-5 inline-flex rounded-full bg-sage px-3 py-1.5 text-sm font-medium text-white">See the builder price, our price and your saving</p>}
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-14 max-w-[1200px] px-5 md:px-8">
        <CategoryBar active={slug} />
        <div className="mt-6 pb-20">
          <Listing projects={projectsIn(slug)} showSaving={hot} plots={slug === "plots"} />
        </div>
      </div>
    </>
  );
}
