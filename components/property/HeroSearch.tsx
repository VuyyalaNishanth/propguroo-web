"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BUDGETS } from "./SearchBar";
import { ICheck, IChevronDown, IClose, ISearch } from "@/components/ui/Icons";
import { DEFAULT_CITY, LOCALITIES, PROJECTS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { matches, type Filters } from "@/lib/filter";

type Opt = { value: string; label: string };

// Builder names come from the listings; every listing is "Sample builder" until real names are cleared for public pages.
const builderOptions = (): Opt[] => [{ value: "", label: "Any" }, ...[...new Set(PROJECTS.map((p) => p.builder))].map((b) => ({ value: b, label: b }))];
const TYPES: Opt[] = [
  { value: "", label: "Any" },
  { value: "plot", label: "Plotted" },
  { value: "flat", label: "Apartments" },
  { value: "villa", label: "Villas" },
  { value: "townhouse", label: "Town house" }, // duplex homes in the listings
];
// who the home is for — not live yet: the list opens but every option is marked "Upcoming"
const GROUPS: Opt[] = [
  { value: "professional", label: "Professional" },
  { value: "family", label: "Family" },
  { value: "friends", label: "Friends" },
  { value: "others", label: "Others" },
];
const SIZES: Opt[] = [
  { value: "", label: "Any" },
  { value: "2", label: "2 BHK" },
  { value: "3", label: "3 BHK" },
  { value: "4", label: "4 BHK" },
];
const PRICES: Opt[] = BUDGETS.map((b) => ({ value: b.value, label: b.value ? b.label : "Any" }));
const AVAILABILITY: Opt[] = [
  { value: "", label: "Any status" },
  { value: "hot-deal", label: "Hot Deals" },
  { value: "new-launch", label: "New launch" },
  { value: "ready", label: "Ready to move" },
  { value: "under-construction", label: "Under construction" },
];

type Key = "builder" | "type" | "size" | "budget" | "filters";

const label = "block text-[10.5px] font-semibold uppercase tracking-[0.22em] text-limewash/65";
const panel =
  "absolute bottom-full left-0 z-30 mb-2 min-w-full overflow-hidden rounded-xl bg-charcoal/90 p-1.5 text-limewash shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/15 backdrop-blur-xl";
const pop = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 6 }, transition: { duration: 0.18 } };

/**
 * Hero search over the video: one long glass bar — BUILDERS · PROPERTY TYPE · SIZES · PRICES · [filters] · SEARCH.
 * Lists open upward so they never slide under the category bar below the hero.
 */
export default function HeroSearch() {
  const router = useRouter();
  const [open, setOpen] = useState<Key | null>(null);
  const [builder, setBuilder] = useState("");
  const [type, setType] = useState("");
  const [size, setSize] = useState("");
  const [budget, setBudget] = useState("");
  const [locs, setLocs] = useState<string[]>([]);
  const [possession, setPossession] = useState("");
  // the city picked in the header's location toggle
  const city = useStore((s) => s.city) ?? DEFAULT_CITY;
  const [groupOpen, setGroupOpen] = useState(false);
  const groupRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!groupOpen) return;
    const down = (e: PointerEvent) => !groupRef.current?.contains(e.target as Node) && setGroupOpen(false);
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [groupOpen]);
  const ref = useRef<HTMLFormElement>(null);
  const [sheet, setSheet] = useState(false); // phones get a full-screen sheet instead
  const panelRef = useRef<HTMLDivElement>(null);

  // close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !panelRef.current?.contains(t)) setOpen(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // the phone sheet covers the screen: hold the page still underneath
  useEffect(() => {
    if (!(sheet && open === "filters")) return;
    const html = document.documentElement;
    html.classList.add("lenis-stopped");
    return () => html.classList.remove("lenis-stopped");
  }, [sheet, open]);

  const plot = type === "plot";
  const extra = locs.length + (possession ? 1 : 0);

  // live count for the advanced-filters footer — the same rules the results page uses
  const count = useMemo(() => {
    const bhk = size && !plot ? Number(size) : undefined;
    const f: Filters = {
      builders: builder ? [builder] : undefined,
      kinds: type ? [bhk ? `${type}-${bhk}` : type] : undefined,
      bhk: !type && bhk ? [bhk] : undefined,
      budget: budget || undefined,
      locs: locs.length ? locs : undefined,
      possession: (possession || undefined) as Filters["possession"],
      city,
    };
    return PROJECTS.filter((p) => matches(p, f)).length;
  }, [builder, type, size, budget, locs, possession, plot, city]);

  const reset = () => {
    setBuilder("");
    setType("");
    setSize("");
    setBudget("");
    setLocs([]);
    setPossession("");
  };

  /** one row of square chips (reference: advanced filters) */
  const chips = (title: string, opts: Opt[], isOn: (v: string) => boolean, pick: (v: string) => void, disabled = false, after?: React.ReactNode) => (
    <fieldset className={`min-w-0 ${disabled ? "pointer-events-none opacity-40" : ""}`} disabled={disabled}>
      <legend className={label}>{title}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {opts.map((o) => {
          const on = isOn(o.value);
          return (
            <button
              key={o.value || "any"}
              type="button"
              aria-pressed={on}
              onClick={() => pick(o.value)}
              className={`rounded-[3px] px-3 py-1.5 text-[13.5px] font-medium transition-colors ${on ? "bg-limewash text-charcoal" : "text-limewash ring-1 ring-inset ring-white/25 hover:ring-white/60"}`}
            >
              {o.label}
            </button>
          );
        })}
        {after}
      </div>
    </fieldset>
  );

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    q.set("city", city);
    if (builder) q.set("builder", builder);
    if (type) q.set("type", type);
    if (size && !plot) q.set("size", size);
    if (budget) q.set("budget", budget);
    if (locs.length) q.set("loc", locs.join(","));
    if (possession) q.set("possession", possession);
    router.push(`/search${q.size ? `?${q}` : ""}`);
  };

  const field = (key: Exclude<Key, "filters">, title: string, opts: Opt[], value: string, set: (v: string) => void, edge: string, disabled = false) => {
    const current = opts.find((o) => o.value === value)?.label ?? "Any";
    return (
      <div className={`relative min-w-0 border-white/15 ${edge}`}>
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open === key}
          onClick={() => setOpen(open === key ? null : key)}
          className="group flex h-full w-full flex-col items-start px-5 py-4 text-left transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-45 md:px-7 md:py-5"
        >
          <span className={label}>{title}</span>
          <span className="mt-2 flex max-w-full items-center gap-2 text-[16px] text-limewash md:text-[17px]">
            <span className="truncate">{disabled ? "—" : current}</span>
            <IChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${open === key ? "rotate-180" : ""}`} />
          </span>
        </button>
        <AnimatePresence>
          {open === key && (
            <motion.ul {...pop} role="listbox" aria-label={title} className={`${panel} max-h-72 overflow-y-auto`} data-lenis-prevent>
              {opts.map((o) => (
                <li key={o.value || "any"} role="option" aria-selected={o.value === value}>
                  <button
                    type="button"
                    onClick={() => {
                      set(o.value);
                      setOpen(null);
                    }}
                    className={`flex w-full items-center justify-between gap-6 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-[15px] transition-colors hover:bg-white/10 ${o.value === value ? "text-sand" : ""}`}
                  >
                    {o.label}
                    {o.value === value && <ICheck size={16} />}
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // phones: a full-screen sheet (portalled to <body> so it sits above the header); larger screens: a panel over the bar
  const panelBody = (
      <AnimatePresence>
        {open === "filters" && (
          <motion.div
            {...pop}
            role="dialog"
            aria-label="Advanced filters"
            ref={panelRef}
            className={`${sheet ? "fixed inset-0 z-[80] overflow-hidden" : "absolute inset-x-0 bottom-full z-30 mb-2 rounded-md"} flex flex-col bg-[#1c1b19]/95 text-limewash shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-xl`}
          >
            <div className={`flex-1 px-5 pb-5 pt-4 md:px-7 ${sheet ? "overflow-y-auto" : ""}`} data-lenis-prevent>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-limewash/85">
                  <span className="h-px w-6 bg-limewash/50" /> Advanced filters
                </p>
                <button type="button" aria-label="Close filters" onClick={() => setOpen(null)} className="grid size-9 place-items-center rounded-full ring-1 ring-white/30 transition hover:bg-white/10 hover:ring-white/60">
                  <IClose size={18} />
                </button>
              </div>

              <div className="mt-3 grid gap-x-10 gap-y-4 md:grid-cols-3">
                <div className="md:col-span-2">
                {chips(
                  "Location",
                  [{ value: "", label: "Any" }, ...LOCALITIES.filter((l) => l.city === city).map((l) => ({ value: l.slug, label: l.name }))],
                  (v) => (v ? locs.includes(v) : locs.length === 0),
                  (v) => setLocs(!v ? [] : locs.includes(v) ? locs.filter((x) => x !== v) : [...locs, v]),
                )}
                </div>
                {chips("Builders", builderOptions(), (v) => v === builder, (v) => setBuilder(v))}
              </div>

              <div className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-3">
                {chips("Property type", TYPES, (v) => v === type, (v) => setType(v))}
                {chips("Sizes", SIZES, (v) => v === size, (v) => setSize(v), plot)}
                {chips("Price range", PRICES, (v) => v === budget, (v) => setBudget(v))}
              </div>

              <div className="mt-4">
                {chips(
                  "Availability",
                  AVAILABILITY,
                  (v) => v === possession,
                  (v) => setPossession(v),
                  false,
                  // Group by: not live yet — clicking it shows the options marked "Upcoming"
                  <span ref={groupRef} className="relative inline-flex">
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={groupOpen}
                      onClick={() => setGroupOpen((v) => !v)}
                      className={`flex h-[33px] items-center gap-2.5 rounded-[3px] pl-3 pr-2.5 text-[13.5px] font-medium ring-1 ring-inset transition-colors ${groupOpen ? "ring-white/60" : "ring-white/25 hover:ring-white/60"}`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-limewash/60">Group by</span>
                      <span className="rounded-full bg-sand/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sand">Upcoming</span>
                      <IChevronDown size={16} className={`transition-transform ${groupOpen ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence>
                      {groupOpen && (
                        <motion.ul
                          {...pop}
                          role="listbox"
                          aria-label="Group by (upcoming)"
                          className="absolute bottom-full left-0 z-10 mb-2 w-[260px] rounded-md bg-[#2a2926] p-1.5 shadow-[0_20px_50px_-15px_rgb(0_0_0/0.7)] ring-1 ring-white/15"
                        >
                          {GROUPS.map((g) => (
                            <li key={g.value} role="option" aria-selected={false} aria-disabled className="flex cursor-not-allowed items-center justify-between rounded px-3 py-2.5 text-[14px] text-limewash/55">
                              {g.label}
                              <span className="rounded-full bg-sand/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sand">Upcoming</span>
                            </li>
                          ))}
                          <li className="border-t border-white/10 px-3 pb-1 pt-2.5 text-[12px] text-limewash/55">Grouped search is coming soon.</li>
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </span>,
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5 md:px-8 md:py-4">
              <p className="text-[14px] text-limewash/80" aria-live="polite">
                {count === 0 ? "No projects match yet. Try widening a filter." : `${count} ${count === 1 ? "project matches" : "projects match"} your criteria.`}
              </p>
              <button type="button" onClick={reset} className="text-[11px] font-semibold uppercase tracking-[0.24em] text-limewash/70 transition hover:text-limewash">
                Reset
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
  );
  const filtersPanel = sheet && typeof document !== "undefined" ? createPortal(panelBody, document.body) : panelBody;

  return (
    <motion.form
      ref={ref}
      onSubmit={go}
      role="search"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative grid grid-cols-2 rounded-md border border-white/20 bg-charcoal/35 text-limewash shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] backdrop-blur-md md:grid-cols-[1.25fr_1fr_1fr_1fr_auto_auto]"
    >
      {field("builder", "Builders", builderOptions(), builder, setBuilder, "")}
      {field("type", "Property type", TYPES, type, setType, "border-l")}
      {field("size", "Sizes", SIZES, size, setSize, "max-md:border-t md:border-l", plot)}
      {field("budget", "Prices", PRICES, budget, setBudget, "border-l max-md:border-t")}

      {/* advanced filters: opens a wide panel over the bar */}
      <div className="border-white/15 max-md:border-t md:border-l">
        <button
          type="button"
          aria-label="Advanced filters"
          aria-haspopup="dialog"
          aria-expanded={open === "filters"}
          onClick={() => {
            setSheet(window.innerWidth < 768);
            setOpen(open === "filters" ? null : "filters");
          }}
          className={`relative flex h-full w-full items-center justify-center gap-2.5 px-5 py-4 transition-colors hover:bg-white/[0.06] md:px-6 ${open === "filters" ? "bg-white/10" : ""}`}
        >
          <SlidersIcon />
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-limewash/80 md:hidden">Filters</span>
          {extra > 0 && <span className="absolute right-2 top-2 grid size-[18px] place-items-center rounded-full bg-terracotta text-[10px] font-semibold text-white md:right-3 md:top-3">{extra}</span>}
        </button>
      </div>
      {filtersPanel}

      <button
        type="submit"
        className="flex items-center justify-center gap-2.5 border-white/15 bg-white/[0.08] px-8 py-4 text-[12px] font-semibold uppercase tracking-[0.24em] text-limewash transition-colors hover:bg-terracotta max-md:border-t md:border-l md:px-10"
      >
        <ISearch size={16} /> Search
      </button>
    </motion.form>
  );
}

function SlidersIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}
