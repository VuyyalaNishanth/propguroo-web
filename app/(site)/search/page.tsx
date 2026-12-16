import type { Metadata } from "next";
import Listing from "@/components/property/Listing";
import SearchBar from "@/components/property/SearchBar";
import { LOCALITIES, PROJECTS } from "@/lib/data";
import type { Filters } from "@/lib/filter";

export const metadata: Metadata = { title: "Search homes for sale in Bangalore" };

type Props = {
  searchParams: Promise<{ loc?: string; type?: string; budget?: string; builder?: string; size?: string; possession?: string; q?: string }>;
};

/** 7. Search results. Takes the hero search (builder, type, size, budget, loc list, possession) and the compact bar's older "flat-3" style type.
 *  (Map view with price pins needs the Google Maps key — not wired yet.) */
export default async function SearchPage({ searchParams }: Props) {
  const { loc, type, budget, builder, size, possession, q } = await searchParams;
  const locs = loc ? loc.split(",").filter(Boolean) : undefined;
  const bhk = size && /^\d$/.test(size) ? Number(size) : undefined;
  // "flat" + 3 → "flat-3"; a size with no type filters on BHK alone; plots have no BHK
  const kinds = type ? [bhk && !type.includes("-") && type !== "plot" ? `${type}-${bhk}` : type] : undefined;
  const initial: Filters = {
    q: q?.trim() || undefined,
    locs,
    kinds,
    bhk: !type && bhk ? [bhk] : undefined,
    budget: budget || undefined,
    builders: builder ? [builder] : undefined,
    possession: (["ready", "under-construction", "new-launch", "hot-deal"] as const).find((x) => x === possession),
  };
  const where = locs?.length === 1 ? LOCALITIES.find((l) => l.slug === locs[0])?.name : undefined;
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-10 md:px-8">
      <h1 className="font-serif text-[36px] leading-tight md:text-[46px]">{q ? `Results for “${q}”` : where ? `Homes in ${where}` : "Search homes"}</h1>
      <div className="mt-6 max-w-[860px]">
        <SearchBar key={q ?? ""} defaults={{ q: q ?? "" }} />
      </div>
      <div className="mt-8">
        <Listing key={JSON.stringify(initial)} projects={PROJECTS} initial={initial} />
      </div>
    </div>
  );
}
