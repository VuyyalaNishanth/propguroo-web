"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { PropertyImage, SaveButton, useCountdown } from "@/components/ui/primitives";
import { ICube } from "@/components/ui/Icons";
import { useCover } from "./useCover";
import ViewCount from "@/components/social/ViewCount";
import { formatPrice, hasWalkthrough, isHotDeal, leadUnit, priceRange, saving, type Project } from "@/lib/data";

export default function PropertyCard({ p, priority, showCountdown }: { p: Project; priority?: boolean; showCountdown?: boolean }) {
  const u = leadUnit(p);
  const cover = useCover(p);
  const deal = isHotDeal(u);
  const save = saving(u);
  const [lo, hi] = priceRange(p);
  const cd = useCountdown(deal && showCountdown ? p.hotDealEndsAt : undefined);
  const walk = hasWalkthrough(p) || deal;
  const configs = p.units[0].kind === "plot" ? `Plots · ${p.units.map((x) => x.sqft).join(", ")} sq ft` : `${[...new Set(p.units.map((x) => x.bhk))].join(", ")} BHK ${p.units[0].kind === "flat" ? "flats" : p.units[0].kind + "s"}`;

  return (
    <motion.article whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className="group relative overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft transition-shadow hover:shadow-lift">
      <Link href={`/project/${p.slug}`} className="block focus-visible:outline-offset-[-2px]">
        <div className="relative aspect-[16/9] overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.05]">
            <PropertyImage src={cover} alt={p.name} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" priority={priority} />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
            {save ? (
              <span className="rounded-full bg-sage px-2.5 py-1 text-xs font-semibold text-white shadow">Save {formatPrice(save.lakh, { trim: true })}</span>
            ) : p.status === "New launch" ? (
              <span className="rounded-full bg-limewash/95 px-2.5 py-1 text-xs font-semibold text-charcoal shadow">New launch</span>
            ) : (
              <span />
            )}
            {walk && (
              <span className="inline-flex items-center gap-1 rounded-full bg-charcoal/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
                <ICube size={13} /> 3D walkthrough
              </span>
            )}
          </div>
          <ViewCount slug={p.slug} className="absolute bottom-3 right-3 rounded-full bg-charcoal/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur" />
          {cd && (
            <span className="absolute bottom-3 left-3 rounded-full bg-charcoal/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur tabular">
              Ends in {cd.days}d {cd.hrs}h
            </span>
          )}
        </div>
        <div className="p-4 pb-5">
          <p className="text-xs text-cement">
            {p.builder} · {p.locality}
          </p>
          <h3 className="mt-1 font-serif text-xl leading-snug text-charcoal">{p.name}</h3>
          <p className="mt-1 text-[13px] text-charcoal/70">
            {deal ? `${u.label} · ${u.sqft.toLocaleString("en-IN")} sq ft · ${p.status}` : `${configs} · ${p.possession}`}
          </p>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            {deal ? (
              <p className="flex items-baseline gap-2">
                <span className="text-xl font-bold tabular">{formatPrice(u.priceLakh)}</span>
                <s className="text-sm text-cement tabular">{formatPrice(u.builderPriceLakh!)}</s>
              </p>
            ) : (
              <p className="text-xl font-bold tabular">
                {formatPrice(lo)}
                {hi !== lo && <span className="font-semibold text-charcoal/70"> – {formatPrice(hi)}</span>}
              </p>
            )}
            {deal && (
              <span className="shrink-0 text-xs font-semibold text-terracotta">
                {u.unitsLeft ? `${u.unitsLeft} ${u.unitsLeft === 1 ? "unit" : "units"} left` : "Sold out"}
              </span>
            )}
          </div>
        </div>
      </Link>
      <SaveButton slug={p.slug} className="absolute right-3 top-12 grid size-9 place-items-center rounded-full bg-white/90 text-charcoal opacity-0 shadow transition group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100" />
    </motion.article>
  );
}
