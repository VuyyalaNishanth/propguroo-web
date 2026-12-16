"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { CategoryIcon } from "@/components/ui/Icons";
import { CATEGORIES } from "@/lib/data";

/** Airbnb-style category icon bar (PRD Home item 2). Icons hop on hover; the active pill slides.
 *  `glass`: see-through dark glass for use over the hero video.
 *  `clear`: transparent on the light page (no fill, thin outline).
 *  `slim`: a light, centred row of small pill chips (icon beside label), used just below the homepage hero. */
export default function CategoryBar({ active, className = "", glass, clear, slim }: { active?: string; className?: string; glass?: boolean; clear?: boolean; slim?: boolean }) {
  const pathname = usePathname();
  const current = active ?? pathname.slice(1);
  if (slim)
    return (
      <nav aria-label="Categories" className={className}>
        <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:justify-center md:gap-2.5 md:px-0">
          {CATEGORIES.map((c, i) => {
            const on = current === c.slug;
            return (
              <motion.li key={c.slug} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.04 * i, duration: 0.35 }} className="shrink-0">
                <Link
                  href={`/${c.slug}`}
                  className={`group inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13.5px] font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                    on ? "border-terracotta bg-terracotta text-white" : "border-charcoal/10 bg-white/70 text-charcoal/85 hover:border-terracotta/40 hover:bg-white hover:text-terracotta hover:shadow-[0_8px_20px_-12px_rgb(43_42_40/0.35)]"
                  }`}
                >
                  <motion.span className={on ? "text-white" : "text-terracotta"} whileHover={{ rotate: c.icon === "flame" ? [0, -10, 10, 0] : 0 }} transition={{ duration: 0.35 }}>
                    <CategoryIcon icon={c.icon} size={16} />
                  </motion.span>
                  {c.short}
                  {c.comingSoon && <span className="rounded-full bg-sand-soft px-1.5 py-px text-[10px] font-semibold text-mud">Soon</span>}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </nav>
    );
  return (
    <nav
      aria-label="Categories"
      className={`${
        glass
          ? "rounded-full border border-white/15 bg-white/[0.08] p-1 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.7)] backdrop-blur-xl"
          : clear
            ? "rounded-md border border-charcoal/12 bg-transparent p-2"
            : "rounded-[20px] bg-white p-3 shadow-soft"
      } ${className}`}
    >
      <ul className="no-scrollbar flex gap-1 overflow-x-auto md:grid md:grid-cols-7">
        {CATEGORIES.map((c, i) => {
          const on = current === c.slug;
          return (
            <motion.li key={c.slug} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }} className="shrink-0 md:shrink">
              <Link href={`/${c.slug}`} className={`group relative flex text-center font-medium transition-colors ${
                  glass ? "h-full items-center justify-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-[13px]" : "min-w-[104px] flex-col items-center gap-2 px-3 py-4 text-[13px]"
                } ${
                  glass
                    ? `rounded-full ${on ? "text-charcoal" : "text-limewash/90 hover:bg-white/10 hover:text-white"}`
                    : clear
                      ? `rounded ${on ? "text-terracotta" : "text-charcoal hover:bg-charcoal/[0.04] hover:text-terracotta"}`
                      : `rounded-2xl ${on ? "text-terracotta" : "text-charcoal hover:text-terracotta"}`
                }`}
              >
                {on && <motion.span layoutId="cat-pill" className={`absolute inset-0 ${glass ? "rounded-full bg-limewash" : clear ? "rounded bg-sand-soft" : "rounded-2xl bg-sand-soft"}`} transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                <motion.span className="relative" whileHover={{ y: -3, rotate: c.icon === "flame" ? [0, -8, 8, 0] : 0 }} transition={{ duration: 0.35 }}>
                  <CategoryIcon icon={c.icon} size={glass ? 16 : 22} />
                </motion.span>
                <span className="relative">{c.short}</span>
                {c.comingSoon && (
                  <span className={`relative rounded-full px-2 py-0.5 text-[10px] ${glass ? "bg-white/15 px-1.5 py-px text-limewash/80" : "-mt-1 bg-cement-light text-charcoal/70"}`}>{glass ? "Soon" : "Coming soon"}</span>
                )}
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </nav>
  );
}
