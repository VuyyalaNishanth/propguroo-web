"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import PropertyCard from "./PropertyCard";
import { BUDGETS } from "./SearchBar";
import { IClose } from "@/components/ui/Icons";
import { useLead } from "@/components/leads/LeadProvider";
import { CITIES, DEFAULT_CITY, LOCALITIES, cityName, isHotDeal, saving, type Project } from "@/lib/data";
import { matches, matchingUnits, type Filters } from "@/lib/filter";
import { store, useStore } from "@/lib/store";

const TYPE_OPTS = [
  { value: "", label: "Type" },
  { value: "flat", label: "Flats" },
  { value: "villa", label: "Villas and duplexes" },
  { value: "townhouse", label: "Town houses" },
  { value: "plot", label: "Plots" },
];

type Sort = "relevance" | "price-asc" | "price-desc" | "saving" | "newest";

const chip = (on: boolean) =>
  `h-10 shrink-0 rounded-full border px-4 text-sm transition active:scale-[0.97] ${on ? "border-charcoal bg-charcoal text-limewash" : "border-charcoal/15 bg-white text-charcoal hover:border-charcoal/40"}`;
const selectChip = "h-10 shrink-0 cursor-pointer appearance-none rounded-full border border-charcoal/15 bg-white pl-4 pr-8 text-sm outline-none hover:border-charcoal/40 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%232B2A28%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_12px_center] bg-no-repeat";

export default function Listing({
  projects,
  initial,
  showSaving,
  plots,
  showType,
}: {
  projects: Project[];
  initial?: Filters;
  showSaving?: boolean;
  plots?: boolean;
  /** show the Type filter (search page; category pages are already one type) */
  showType?: boolean;
}) {
  const [f, setF] = useState<Filters>(initial ?? {});
  const [sort, setSort] = useState<Sort>(showSaving ? "saving" : "relevance");
  const openLead = useLead();
  // the city comes from the header's location toggle unless the link named one (?city=)
  const pickedCity = useStore((s) => s.city);
  // a link that names a city (?city=) also switches the header's location toggle to it
  useEffect(() => {
    if (initial?.city && initial.city !== store.get().city) store.setCity(initial.city);
  }, [initial?.city]);
  // an area link (e.g. ?loc=whitefield) implies that area's city
  const locCity = f.locs?.length ? LOCALITIES.find((l) => l.slug === f.locs![0])?.city : undefined;
  const city = f.city ?? locCity ?? pickedCity ?? DEFAULT_CITY;
  const cityLive = CITIES.find((c) => c.slug === city)?.live ?? false;
  const areas = LOCALITIES.filter((l) => l.city === city);
  const ff = useMemo(() => ({ ...f, city }), [f, city]);

  const set = (patch: Partial<Filters>) => setF((x) => ({ ...x, ...patch }));
  // a BHK chip replaces any BHK that came in with the type ("flat-3" from search), so the two never contradict
  const toggleBhk = (n: number) =>
    set({ bhk: f.bhk?.includes(n) ? f.bhk.filter((b) => b !== n) : [...(f.bhk ?? []), n], kinds: f.kinds?.map((k) => k.split("-")[0]) });
  const type = f.kinds?.length === 1 ? f.kinds[0].split("-")[0] : "";
  const setType = (v: string) => {
    const bhk = f.kinds?.[0]?.split("-")[1];
    set({ kinds: v ? [bhk && v !== "plot" ? `${v}-${bhk}` : v] : undefined, bhk: v === "plot" ? undefined : f.bhk });
  };
  const clear = () => setF(initial?.city ? { city: initial.city } : {});

  const results = useMemo(() => {
    const list = projects.filter((p) => matches(p, ff));
    const price = (p: Project) => Math.min(...matchingUnits(p, ff).map((u) => u.priceLakh));
    // biggest saving among the homes that match the filters, not the whole project
    const save = (p: Project) => Math.max(0, ...matchingUnits(p, ff).filter(isHotDeal).map((u) => saving(u)!.lakh));
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") sorted.sort((a, b) => price(b) - price(a));
    if (sort === "saving") sorted.sort((a, b) => save(b) - save(a));
    if (sort === "newest") sorted.sort((a, b) => (a.status === "New launch" ? -1 : 0) - (b.status === "New launch" ? -1 : 0));
    return sorted;
  }, [projects, ff, sort]);

  const active = !!(f.budget || f.bhk?.length || f.locs?.length || f.possession || f.kinds?.length || f.builders?.length || f.q);
  const plotsOnly = plots || type === "plot";

  return (
    <div>
      <div className="sticky top-[68px] z-30 -mx-5 bg-limewash/90 px-5 py-3 backdrop-blur-md md:-mx-8 md:px-8">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <select aria-label="Budget" className={selectChip} value={f.budget ?? ""} onChange={(e) => set({ budget: e.target.value || undefined })}>
            {BUDGETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.value ? b.label : "Budget"}
              </option>
            ))}
          </select>
          {showType && (
            <select aria-label="Type" className={selectChip} value={type} onChange={(e) => setType(e.target.value)}>
              {TYPE_OPTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          {!plotsOnly &&
            [2, 3, 4].map((n) => (
              <button key={n} type="button" aria-pressed={!!f.bhk?.includes(n)} onClick={() => toggleBhk(n)} className={chip(!!f.bhk?.includes(n))}>
                {n} BHK
              </button>
            ))}
          <select
            aria-label="Area"
            className={selectChip}
            value={(f.locs?.length ?? 0) > 1 ? "__many" : (f.locs?.[0] ?? "")}
            onChange={(e) => set({ locs: e.target.value && e.target.value !== "__many" ? [e.target.value] : undefined })}
          >
            <option value="">{areas.length ? `All of ${cityName(city)}` : "Area"}</option>
            {(f.locs?.length ?? 0) > 1 && <option value="__many">{f.locs!.length} areas</option>}
            {areas.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
          </select>
          <select aria-label="Availability" className={selectChip} value={f.possession ?? ""} onChange={(e) => set({ possession: (e.target.value || undefined) as Filters["possession"] })}>
            <option value="">Availability</option>
            <option value="hot-deal">Hot Deals</option>
            <option value="new-launch">New launch</option>
            <option value="ready">Ready to move</option>
            <option value="under-construction">Under construction</option>
          </select>
          <span className="mx-1 h-6 w-px shrink-0 bg-charcoal/15" />
          <select aria-label="Sort" className={selectChip} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="relevance">Sort: relevance</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="saving">Biggest saving</option>
            <option value="newest">Newest</option>
          </select>
          <AnimatePresence>
            {active && (
              <motion.button initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} type="button" onClick={clear} className="inline-flex h-10 shrink-0 items-center gap-1 px-2 text-sm font-medium text-terracotta">
                <IClose size={15} /> Clear
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mb-5 mt-4 flex flex-wrap items-center gap-2 text-sm text-charcoal/70" aria-live="polite">
        <span>
          {results.length} {results.length === 1 ? "project" : "projects"} in {cityName(city)}
        </span>
        {f.q && (
          <button type="button" onClick={() => set({ q: undefined })} className="inline-flex items-center gap-1 rounded-full bg-sand-soft px-3 py-1 text-[13px] text-charcoal">
            “{f.q}” <IClose size={13} />
          </button>
        )}
        {f.builders?.map((b) => (
          <button key={b} type="button" onClick={() => set({ builders: f.builders!.filter((x) => x !== b) })} className="inline-flex items-center gap-1 rounded-full bg-sand-soft px-3 py-1 text-[13px] text-charcoal">
            {b} <IClose size={13} />
          </button>
        ))}
      </div>

      {results.length ? (
        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {results.map((p, i) => (
              <motion.div key={p.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3, delay: i * 0.03 }}>
                <PropertyCard p={p} priority={i < 3} showCountdown={showSaving} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : !cityLive ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[var(--radius-card)] border border-dashed border-cement px-6 py-16 text-center">
          <h3 className="font-serif text-2xl">We&apos;re not in {cityName(city)} yet</h3>
          <p className="mx-auto mt-2 max-w-md text-charcoal/70">PropGuroo is live in Bangalore first. Leave your number and we&apos;ll tell you when homes in {cityName(city)} are listed.</p>
          <button type="button" onClick={() => openLead({ kind: "city-notify", city })} className="mt-6 h-11 rounded-full bg-terracotta px-6 text-sm font-semibold text-white">
            Tell me when you open in {cityName(city)}
          </button>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[var(--radius-card)] border border-dashed border-cement px-6 py-16 text-center">
          <h3 className="font-serif text-2xl">No homes match these filters</h3>
          <p className="mt-2 text-charcoal/70">Try a wider budget or another area, or ask an advisor to search for you.</p>
          <button type="button" onClick={clear} className="mt-6 h-11 rounded-full bg-charcoal px-6 text-sm font-semibold text-limewash">
            Clear filters
          </button>
        </motion.div>
      )}
    </div>
  );
}
