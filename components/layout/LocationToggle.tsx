"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IChevronDown, IClose, IPin } from "@/components/ui/Icons";
import { CITIES, DEFAULT_CITY, LOCALITIES, PROJECTS, cityName } from "@/lib/data";
import { store, useStore } from "@/lib/store";

const count = (city: string, loc?: string) => PROJECTS.filter((p) => p.city === city && (!loc || p.localitySlug === loc)).length;

/**
 * Header location toggle. Shows the picked city (Bangalore by default); opens the list of cities.
 * Picking a city or one of its areas opens the listings for it; every listing page then filters by that city.
 */
export default function LocationToggle({ tone }: { tone: "light" | "dark" }) {
  const router = useRouter();
  const city = useStore((s) => s.city) ?? DEFAULT_CITY;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(city);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setActive(city);
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, city]);

  const go = (c: string, loc?: string) => {
    store.setCity(c);
    setOpen(false);
    router.push(`/search?${new URLSearchParams(loc ? { city: c, loc } : { city: c })}`);
  };

  const areas = LOCALITIES.filter((l) => l.city === active);
  const activeCity = CITIES.find((c) => c.slug === active)!;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-9 items-center gap-1 rounded-full border px-2.5 text-[13.5px] font-medium transition-colors ${
          tone === "light" ? "border-white/35 text-limewash hover:border-white" : "border-charcoal/15 text-charcoal hover:border-charcoal/40"
        }`}
      >
        <IPin size={15} className={tone === "light" ? "text-sand" : "text-terracotta"} />
        <span className="max-w-[92px] truncate">{cityName(city)}</span>
        <IChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[55] bg-charcoal/30 md:hidden" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="Choose your city"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="band-light z-[60] bg-white text-charcoal shadow-lift ring-1 ring-charcoal/10 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[85svh] max-md:overflow-y-auto max-md:rounded-t-[24px] max-md:pb-[calc(16px+env(safe-area-inset-bottom))] md:absolute md:left-0 md:top-full md:mt-2 md:w-[560px] md:rounded-[22px]"
            >
              <div className="flex items-center justify-between px-5 pb-2 pt-4">
                <p className="font-serif text-[20px]">Choose your city</p>
                <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-limewash">
                  <IClose size={17} />
                </button>
              </div>
              <div className="grid md:grid-cols-[200px_1fr]">
                <ul className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-3 md:block md:space-y-0.5 md:overflow-visible md:border-r md:border-charcoal/8 md:px-2.5 md:pb-3">
                  {CITIES.map((c) => (
                    <li key={c.slug} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setActive(c.slug)}
                        aria-pressed={active === c.slug}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14.5px] transition-colors ${
                          active === c.slug ? "bg-charcoal text-limewash" : "hover:bg-limewash"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {c.name}
                          {city === c.slug && <span className={`size-1.5 rounded-full ${active === c.slug ? "bg-sand" : "bg-terracotta"}`} aria-label="(current)" />}
                        </span>
                        <span className={`rounded-full px-1.5 py-px text-[10.5px] font-semibold ${c.live ? (active === c.slug ? "bg-sage text-white" : "bg-sage/15 text-sage") : active === c.slug ? "bg-limewash/15" : "bg-sand-soft text-mud"}`}>
                          {c.live ? `${count(c.slug)} projects` : "Soon"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="px-5 pb-5 md:px-5 md:pt-1">
                  {activeCity.live ? (
                    <>
                      <button type="button" onClick={() => go(active)} className="flex w-full items-center justify-between rounded-xl bg-terracotta px-4 py-3 text-left text-[15px] font-semibold text-white transition hover:bg-terracotta-dark">
                        All homes in {activeCity.name}
                        <span className="text-[13px] font-medium text-white/80">{count(active)} projects</span>
                      </button>
                      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/50">Areas</p>
                      <ul className="grid grid-cols-2 gap-1.5">
                        {areas.map((l) => {
                          const n = count(active, l.slug);
                          return (
                            <li key={l.slug}>
                              <button
                                type="button"
                                onClick={() => go(active, l.slug)}
                                disabled={!n}
                                className="w-full rounded-xl border border-charcoal/10 px-3 py-2 text-left transition hover:border-terracotta disabled:opacity-40"
                              >
                                <span className="block text-[14px] font-medium">{l.name}</span>
                                <span className="block text-[12px] text-charcoal/55">
                                  {n} {n === 1 ? "project" : "projects"} · {l.note}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  ) : (
                    <div className="rounded-2xl bg-limewash p-5">
                      <p className="font-serif text-[20px]">{activeCity.name} is coming soon</p>
                      <p className="mt-1.5 text-[14px] text-charcoal/70">We&apos;re live in Bangalore first. Switch to {activeCity.name} to see when homes are listed and ask us to tell you.</p>
                      <button type="button" onClick={() => go(active)} className="mt-4 h-10 rounded-full bg-charcoal px-5 text-sm font-semibold text-limewash">
                        Switch to {activeCity.name}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
