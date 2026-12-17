import type { Metadata } from "next";
import Listing from "@/components/property/Listing";
import SearchBar from "@/components/property/SearchBar";
import { CITIES, LOCALITIES, PROJECTS, cityName } from "@/lib/data";
import type { Filters } from "@/lib/filter";

export const metadata: Metadata = { title: "Search homes for sale in Bangalore" };

type Props = {
  searchParams: Promise<{ loc?: string; type?: string; budget?: string; builder?: string; size?: string; possession?: string; q?: string; city?: string }>;
};

/** 7. Search results. Takes the hero search (builder, type, size, budget, loc list, possession) and the compact bar's older "flat-3" style type.
 *  (Map view with price pins needs the Google Maps key — not wired yet.) */
export default async function SearchPage({ searchParams }: Props) {
  const { loc, type, budget, builder, size, possession, q, city: cityParam } = await searchParams;
  const city = CITIES.find((c) => c.slug === cityParam)?.slug;
  const locs = loc ? loc.split(",").filter(Boolean) : undefined;
  const bhk = size && /^\d$/.test(size) ? Number(size) : undefined;
  // "flat" + 3 → type "flat" and BHK 3, so the BHK chips show it; the older "flat-3" style type is split the same way; plots have no BHK
  const [kind, kindBhk] = (type ?? "").split("-");
  const bhkAll = bhk ?? (kindBhk && /^\d$/.test(kindBhk) ? Number(kindBhk) : undefined);
  const kinds = kind ? [kind] : undefined;
  const initial: Filters = {
    q: q?.trim() || undefined,
    city,
    locs,
    kinds,
    bhk: bhkAll && kind !== "plot" ? [bhkAll] : undefined,
    budget: budget || undefined,
    builders: builder ? [builder] : undefined,
    possession: (["ready", "under-construction", "new-launch", "hot-deal"] as const).find((x) => x === possession),
  };
  const where = locs?.length === 1 ? LOCALITIES.find((l) => l.slug === locs[0])?.name : undefined;
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-10 md:px-8">
      <h1 className="font-serif text-[36px] leading-tight md:text-[46px]">{q ? `Results for “${q}”` : where ? `Homes in ${where}` : city ? `Homes in ${cityName(city)}` : "Search homes"}</h1>
      <div className="mt-6 max-w-[860px]">
        <SearchBar key={q ?? ""} defaults={{ q: q ?? "" }} />
      </div>
      <div className="mt-8">
        <Listing key={JSON.stringify(initial)} projects={PROJECTS} initial={initial} showType />
      </div>
    </div>
  );
}
