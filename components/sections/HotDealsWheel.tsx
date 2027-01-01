"use client";

import { useCover } from "@/components/property/useCover";
import ViewCount from "@/components/social/ViewCount";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { PropertyImage } from "@/components/ui/primitives";
import { IArrowRight, IChevronLeft, IChevronRight, ICube } from "@/components/ui/Icons";
import { PROJECTS, formatPrice, hasWalkthrough, isHotDeal, leadUnit, priceRange, saving, type Project } from "@/lib/data";
import { HotDealsStrip } from "./Sections";

/**
 * "Type B" wheel (Bhargav's sketch, 16 Dec 2026): property banners sit around an oval ring seen in
 * perspective. The section pins while you scroll; scrolling first reveals the ring, then turns it one
 * banner at a time. The ring holds still the moment scrolling stops. Click a side banner to turn it
 * to the front; click the front banner to open the project.
 */

const TILT = 14; // degrees the camera looks down on the ring, which makes it read as an oval
const REVEAL = 0.14; // share of the scroll used to reveal the ring before it starts turning
const VH_PER_ITEM = 48; // scroll length per banner, in vh

/** Hot Deals first, then everything else, so the wheel always has enough banners to form a ring. */
function wheelProjects(): Project[] {
  const hot = PROJECTS.filter((p) => p.categories.includes("hot-deals"));
  return [...hot, ...PROJECTS.filter((p) => !hot.includes(p))];
}

function ringHalfWidth(n: number, R: number, W: number, P: number) {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    for (const e of [-W / 2, W / 2]) {
      const x = R * Math.sin(a) + e * Math.cos(a);
      const z = R * Math.cos(a) - e * Math.sin(a);
      m = Math.max(m, Math.abs((x * P) / (P - z)));
    }
  }
  return m;
}

function useCardWidth() {
  const [size, setSize] = useState({ w: 340, vw: 1440 });
  useEffect(() => {
    // fit both ways: wide enough to read, short enough that ring + details fit the screen height
    const set = () =>
      setSize({
        w: Math.round(Math.max(190, Math.min(360, window.innerWidth * 0.5, (window.innerHeight - 390) * 0.95))),
        vw: window.innerWidth,
      });
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  return size;
}

function scrollToY(y: number) {
  const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
  if (lenis) lenis.scrollTo(y, { duration: 1.2 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export default function HotDealsWheel() {
  const reduce = useReducedMotion();
  if (reduce) return <HotDealsStrip />;
  return <Wheel />;
}

function Wheel() {
  const router = useRouter();
  const items = wheelProjects();
  const n = items.length;
  const step = 360 / n;
  const { w: W, vw } = useCardWidth();
  const narrow = vw < 640;
  // phones: taller banners and a tighter ring, so the scaled-to-fit ring still fills the screen
  const H = Math.round(W * (narrow ? 1.05 : 0.72));
  const R = Math.round((W / 2 / Math.tan(Math.PI / n)) * (narrow ? 1.0 : 1.12));
  const P = Math.round(R * 3.2);
  // the ring's widest point on screen (perspective included); on narrow windows the whole stage
  // is scaled down to fit so the side banners never run off the edges
  const fit = Math.min(1, (vw - 24) / (2 * ringHalfWidth(n, R, W, P)));
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  // everything below follows `smooth` directly (no React re-render per scroll frame)
  const posMV = useTransform(smooth, (v) => wheelPos(v, n));
  const revealMV = useTransform(smooth, (v) => Math.min(1, v / REVEAL));
  const easeMV = useTransform(revealMV, (r) => 1 - Math.pow(1 - r, 3));
  const ringTransform = useTransform([posMV, easeMV] as MotionValue<number>[], ([pos, e]: number[]) =>
    `translateY(${(1 - e) * 80}px) translateZ(${-R}px) rotateX(${-TILT}deg) rotateY(${-pos * step + (1 - e) * 40}deg) scale(${0.85 + 0.15 * e})`,
  );
  const floorTransform = useTransform(easeMV, (e) => `translateY(${(1 - e) * 80}px) scale(${0.85 + 0.15 * e})`);
  const [active, setActive] = useState(0);
  useMotionValueEvent(posMV, "change", (p) => {
    const a = Math.round(p);
    if (a !== active) setActive(a);
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const target = REVEAL + (i / (n - 1)) * (0.96 - REVEAL);
    scrollToY(top + span * target + 2);
  };

  const a = items[active];
  const u = leadUnit(a);
  const deal = isHotDeal(u);
  const save = saving(u);
  const [lo, hi] = priceRange(a);

  return (
    <section ref={ref} aria-labelledby="hd" className="relative" style={{ height: `${100 + n * VH_PER_ITEM}vh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-20 pb-24 md:pt-24 md:pb-6">
        {/* heading */}
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-end justify-between gap-4 px-5 md:px-8">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">Hot Deals · limited units</p>
            <h2 id="hd" className="font-serif text-[28px] leading-tight text-charcoal md:text-[34px]">
              Move-in ready. Priced below market.
            </h2>
          </div>
          <Link href="/hot-deals" className="group inline-flex items-center gap-1 border-b border-terracotta pb-0.5 text-sm font-medium">
            See all Hot Deals <IArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* the ring */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center" >
          <div className="absolute inset-0 flex items-center justify-center" style={{ transform: fit < 1 ? `scale(${fit.toFixed(3)})` : undefined, perspective: `${P}px`, perspectiveOrigin: "50% 30%" }}>
          {/* floor: a flat oval drawn behind the ring (outside its 3D space, so it can never cut across a card) */}
          <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2" style={{ opacity: easeMV, transform: floorTransform }}>
            <div
              className="-translate-x-1/2 rounded-[50%] border-[10px] border-sand/60 md:border-[12px]"
              style={{
                width: R * 2.05 + W * 0.2,
                height: (R * 2.05 + W * 0.2) * 0.3,
                marginTop: H * 0.22,
                background: "radial-gradient(ellipse, rgb(216 195 165 / 0.08) 50%, rgb(216 195 165 / 0.32) 70%, transparent 71%)",
              }}
            />
          </motion.div>
          <motion.div className="relative" style={{ width: W, height: H, transformStyle: "preserve-3d", transform: ringTransform }}>
            {items.map((p, i) => (
              <WheelCard
                key={p.slug}
                p={p}
                i={i}
                n={n}
                R={R}
                posMV={posMV}
                revealMV={revealMV}
                isFront={i === active}
                onClick={() => (i === active ? router.push(`/project/${p.slug}`) : goTo(i))}
              />
            ))}
          </motion.div>
          </div>
        </div>

        {/* details of the front banner + controls */}
        <motion.div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col items-center gap-3 px-5 pt-2 md:px-8" style={{ opacity: easeMV }}>
          <motion.div key={a.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="text-center">
            <p className="text-[13px] text-charcoal/70">
              {deal ? `${u.label} · ${u.sqft.toLocaleString("en-IN")} sq ft · ${a.status}` : `${a.status} · possession ${a.possession}`}
              {save && <span className="block font-semibold text-sage sm:ml-2 sm:inline">You save {formatPrice(save.lakh, { trim: true })}</span>}
            </p>
            <p className="mt-1 text-lg font-bold tabular">
              {deal ? formatPrice(u.priceLakh) : hi !== lo ? `${formatPrice(lo)} – ${formatPrice(hi)}` : formatPrice(lo)}
              {deal && <s className="ml-2 text-sm font-normal text-cement">{formatPrice(u.builderPriceLakh!)}</s>}
            </p>
          </motion.div>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Previous home" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} className="grid size-10 place-items-center rounded-full bg-white shadow-soft transition hover:bg-sand-soft disabled:opacity-40">
              <IChevronLeft size={18} />
            </button>
            <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label="Homes on the wheel">
              {items.map((p, i) => (
                <button
                  key={p.slug}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={p.name}
                  onClick={() => goTo(i)}
                  className={`h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-terracotta" : "w-1.5 bg-charcoal/25 hover:bg-charcoal/50"}`}
                />
              ))}
            </div>
            <button type="button" aria-label="Next home" onClick={() => goTo(Math.min(n - 1, active + 1))} disabled={active === n - 1} className="grid size-10 place-items-center rounded-full bg-white shadow-soft transition hover:bg-sand-soft disabled:opacity-40">
              <IChevronRight size={18} />
            </button>
            <Link href={`/project/${a.slug}`} className="ml-2 inline-flex h-10 items-center whitespace-nowrap gap-1.5 rounded-full bg-terracotta px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgb(194_99_58/0.8)] transition hover:bg-terracotta-dark">
              View home <IArrowRight size={15} />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** the ring position (0 … n-1) for a scroll progress; each banner dwells at the front before the turn */
function wheelPos(v: number, n: number) {
  const turn = Math.min(1, Math.max(0, (v - REVEAL) / (0.96 - REVEAL)));
  const raw = turn * (n - 1);
  const base = Math.floor(raw);
  const f = raw - base;
  const g = f < 0.3 ? 0 : f > 0.7 ? 1 : ((t) => t * t * (3 - 2 * t))((f - 0.3) / 0.4);
  return Math.min(n - 1, base + g);
}

function WheelCard({
  p,
  i,
  n,
  R,
  posMV,
  revealMV,
  isFront,
  onClick,
}: {
  p: Project;
  i: number;
  n: number;
  R: number;
  posMV: MotionValue<number>;
  revealMV: MotionValue<number>;
  isFront: boolean;
  onClick: () => void;
}) {
  const cover = useCover(p);
  const step = 360 / n;
  const appear = useTransform(revealMV, (r) => Math.min(1, Math.max(0, r * (n + 2) - i)));
  const transform = useTransform(appear, (a) => `rotateY(${i * step}deg) translateZ(${R}px) scale(${0.6 + 0.4 * a})`);
  const visibility = useTransform(appear, (a) => (a > 0 ? "visible" : "hidden"));
  const filter = useTransform(posMV, (pos) => {
    const facing = Math.max(0, Math.cos(((i - pos) * step * Math.PI) / 180));
    return `brightness(${0.55 + 0.45 * facing}) saturate(${0.5 + 0.5 * facing})`;
  });
  return (
    <motion.button
      type="button"
      aria-label={isFront ? `Open ${p.name}` : `Turn to ${p.name}`}
      tabIndex={isFront ? 0 : -1}
      onClick={onClick}
      className="absolute inset-0 cursor-pointer"
      style={{ transformStyle: "preserve-3d", transform, visibility }}
    >
      <motion.span
        className="absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-lift ring-1 ring-black/5"
        style={{ backfaceVisibility: "hidden", opacity: appear, filter }}
      >
        <PropertyImage src={cover} alt={p.name} sizes="360px" priority={i < 3} />
        <span className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/10 to-transparent" />
        <BannerText p={p} />
      </motion.span>
      <motion.span aria-hidden className="absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-sand" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", opacity: appear }}>
        <span className="absolute inset-0 scale-x-[-1] opacity-40 blur-[1px]">
          <PropertyImage src={cover} alt="" sizes="200px" />
        </span>
      </motion.span>
    </motion.button>
  );
}

function BannerText({ p }: { p: Project }) {
  const u = leadUnit(p);
  const save = saving(u);
  return (
    <>
      <span className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
        {save ? (
          <span className="rounded-full bg-sage px-2.5 py-1 text-xs font-semibold text-white shadow">Save {formatPrice(save.lakh, { trim: true })}</span>
        ) : (
          <span className="rounded-full bg-limewash/95 px-2.5 py-1 text-xs font-semibold text-charcoal shadow">{p.status === "New launch" ? "New launch" : p.status}</span>
        )}
        {(hasWalkthrough(p) || isHotDeal(u)) && (
          <span className="inline-flex items-center gap-1 rounded-full bg-charcoal/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            <ICube size={13} /> 3D
          </span>
        )}
      </span>
      <ViewCount slug={p.slug} className="absolute bottom-4 right-3 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur" />
      <span className="absolute inset-x-0 bottom-0 p-4 pr-16 text-left text-white">
        <span className="block text-[11px] text-white/75">{p.locality}</span>
        <span className="block font-serif text-lg leading-snug md:text-xl">{p.name}</span>
      </span>
    </>
  );
}
