"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform, useReducedMotion, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import BuilderSkyline from "./BuilderSkyline";
import { useLead } from "@/components/leads/LeadProvider";
import { IArrowRight, IPhone } from "@/components/ui/Icons";
import { BUILDERS, liveProjects, type Builder } from "@/lib/builders";

/*
 * /builders opening, told on scroll (desktop):
 *  1. heading on the left, the skyline on the right
 *  2. scroll: the skyline zooms in and is cut into a circle in the centre; the page turns dark
 *  3. scroll: the circle glides to the right; the left side walks through the builder network,
 *     and the circle zooms onto each builder's tower in turn
 * Phones get a static version (heading, skyline, then the builders as a list).
 */

const PARTNERS = BUILDERS.filter((b) => !b.soon);
const EASE = [0.22, 1, 0.36, 1] as const;

// where each tower sits inside the square stage (fractions of the stage), matching BuilderSkyline's drawing
const FOCUS: Record<string, [number, number]> = {
  brigade: [0.5, 0.44],
  sattva: [0.79, 0.62],
  "brik-boly": [0.2, 0.68],
};

// scroll progress → which slide the left side shows (0 = network intro, then one per builder)
const SLIDE_AT = [0.42, 0.56, 0.71, 0.86];

function Intro() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand">Our builder network</p>
      <h2 className="mt-3 font-serif text-[40px] leading-[1.05] text-limewash lg:text-[52px]">
        {PARTNERS.length} builders.
        <br />
        <span className="italic text-terracotta">One</span> desk.
      </h2>
      <p className="mt-4 max-w-[420px] text-[16px] leading-relaxed text-limewash/70">Every project is RERA-registered and checked by us before it is listed.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {PARTNERS.map((b) => (
          <span key={b.slug} className="inline-flex items-center gap-2 rounded-full border border-limewash/15 bg-limewash/5 py-1 pl-1 pr-3.5 text-[13.5px] font-medium text-limewash">
            <span className="grid size-7 place-items-center rounded-full text-[10px] font-bold" style={{ background: b.tone === "#2B2A28" ? "#C2633A" : b.tone }}>
              {b.mono}
            </span>
            {b.name}
          </span>
        ))}
      </div>
    </>
  );
}

function BuilderSlide({ b, i }: { b: Builder; i: number }) {
  const open = useLead();
  const live = liveProjects(b).length;
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sand">
        Builder {String(i + 1).padStart(2, "0")} / {String(PARTNERS.length).padStart(2, "0")}
      </p>
      <h2 className="mt-3 font-serif text-[44px] leading-none text-limewash lg:text-[58px]">{b.name}</h2>
      <p className="mt-4 max-w-[420px] text-[16px] leading-relaxed text-limewash/70">RERA-registered projects only. Full profile appears as the partnership is confirmed.</p>
      <dl className="mt-6 grid max-w-[420px] grid-cols-4 gap-4 border-y border-limewash/12 py-4">
        {[
          ["Since", b.since],
          ["Based in", b.hq],
          ["Delivered", b.delivered],
          ["Ongoing", b.ongoing],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[10.5px] uppercase tracking-wider text-limewash/45">{k}</dt>
            <dd className="mt-1 font-serif text-[18px] text-limewash">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => open({ kind: "callback" })} className="inline-flex h-11 items-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-white transition hover:bg-terracotta-dark">
          <IPhone size={16} /> Ask about {b.name}
        </button>
        <span className="text-sm text-limewash/55">{live ? `${live} live project${live > 1 ? "s" : ""}` : "Listings coming soon"}</span>
      </div>
    </>
  );
}

/** a value that follows the scroll through keyframes */
const useKeys = (p: MotionValue<number>, at: number[], vals: number[]) => useTransform(p, at, vals);

function Desktop() {
  const ref = useRef<HTMLElement>(null);
  const stageBox = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1100);
  const [S, setS] = useState(460);
  useEffect(() => {
    const measure = () => {
      const w = Math.min(window.innerWidth, 1200) - 64;
      setW(w);
      setS(Math.min(w * 0.42, (window.innerHeight - 68) * 0.74, 500));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  // theme: light → dark as the skyline turns into a circle
  const bg = useTransform(p, [0.1, 0.28], ["#F5F2EC", "#2B2A28"]);
  // heading leaves, builder content arrives
  const heroOpacity = useKeys(p, [0, 0.06, 0.18], [1, 1, 0]);
  const heroY = useKeys(p, [0.06, 0.18], [0, -40]);
  const leftOpacity = useKeys(p, [0.34, 0.44], [0, 1]);
  const leftX = useKeys(p, [0.34, 0.44], [-30, 0]);

  // the stage: right → centre (circle) → right
  const right = W * 0.26;
  const stageX = useKeys(p, [0, 0.1, 0.28, 0.42], [right, right, 0, right]);
  const stageScale = useKeys(p, [0, 0.1, 0.28, 0.42], [1, 1, 1.12, 0.96]);
  const radius = useTransform(p, [0.1, 0.26], ["0%", "50%"]);
  const fill = useTransform(p, [0.1, 0.26], ["rgba(239,228,212,0)", "rgba(239,228,212,1)"]);
  const ring = useKeys(p, [0.22, 0.32], [0, 1]);

  // zoom inside the circle: overview, then each tower in turn
  const b0 = FOCUS[PARTNERS[0]?.slug] ?? [0.5, 0.5];
  const b1 = FOCUS[PARTNERS[1]?.slug] ?? [0.5, 0.5];
  const b2 = FOCUS[PARTNERS[2]?.slug] ?? [0.5, 0.5];
  const K = [0, 0.1, 0.28, 0.5, 0.58, 0.66, 0.73, 0.81, 0.88, 1];
  const z = useKeys(p, K, [1, 1, 1.18, 1.18, 1.85, 1.85, 1.85, 1.85, 1.85, 1.85]);
  const fx = useKeys(p, K, [0.5, 0.5, 0.5, 0.5, b0[0], b0[0], b1[0], b1[0], b2[0], b2[0]]);
  const fy = useKeys(p, K, [0.5, 0.5, 0.5, 0.5, b0[1], b0[1], b1[1], b1[1], b2[1], b2[1]]);
  const innerX = useTransform([z, fx] as MotionValue<number>[], ([zz, f]: number[]) => (0.5 - f) * S * zz);
  const innerY = useTransform([z, fy] as MotionValue<number>[], ([zz, f]: number[]) => (0.5 - f) * S * zz);

  const [slide, setSlide] = useState(0);
  useMotionValueEvent(p, "change", (v) => {
    let s = 0;
    SLIDE_AT.forEach((at, i) => v >= at && (s = i));
    setSlide(s);
  });

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + (el.offsetHeight - window.innerHeight) * (SLIDE_AT[i] + 0.04);
    const l = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } }).__lenis;
    if (l) l.scrollTo(y);
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <motion.section ref={ref} style={{ backgroundColor: bg, height: "460vh" }} className="relative -mt-px hidden md:block">
      <div className="sticky top-[68px] h-[calc(100svh-68px)] overflow-hidden">
        <div className="relative mx-auto h-full max-w-[1200px] px-8">
          {/* 1. opening heading */}
          <motion.div style={{ opacity: heroOpacity, y: heroY }} className="absolute inset-y-0 left-8 flex w-[46%] flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">Builders</p>
            <h1 className="mt-3 font-serif text-[46px] leading-[1.05] lg:text-[60px]">
              Top builders,
              <br />
              one trusted desk
            </h1>
            <p className="mt-4 max-w-[400px] text-[17px] leading-relaxed text-charcoal/70">Only RERA-registered projects from established builders.</p>
            <motion.p
              className="mt-10 inline-flex items-center gap-2 text-[13px] font-medium text-charcoal/50"
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <IArrowRight size={14} className="rotate-90" /> Scroll to meet them
            </motion.p>
          </motion.div>

          {/* 3. builder content on the left */}
          <motion.div style={{ opacity: leftOpacity, x: leftX }} className="absolute inset-y-0 left-8 flex w-[44%] flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div key={slide} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.35, ease: EASE }}>
                {slide === 0 ? <Intro /> : <BuilderSlide b={PARTNERS[slide - 1]} i={slide - 1} />}
              </motion.div>
            </AnimatePresence>
            {/* progress: tap to jump */}
            <div className="mt-10 flex gap-2">
              {SLIDE_AT.map((_, i) => (
                <button key={i} type="button" onClick={() => jump(i)} aria-label={i === 0 ? "Builder network" : PARTNERS[i - 1]?.name} className="group py-2">
                  <span className={`block h-[3px] rounded-full transition-all duration-500 ${i === slide ? "w-10 bg-terracotta" : "w-5 bg-limewash/25 group-hover:bg-limewash/50"}`} />
                </button>
              ))}
            </div>
          </motion.div>

          {/* 2. the skyline stage: becomes a circle, zooms, moves */}
          <div ref={stageBox} className="pointer-events-none absolute left-1/2 top-1/2" style={{ width: S, height: S, marginLeft: -S / 2, marginTop: -S / 2 }}>
            <motion.div style={{ x: stageX, scale: stageScale }} className="relative size-full">
              <motion.div style={{ opacity: ring }} className="absolute -inset-4 rounded-full border border-sand/40" />
              <motion.div style={{ opacity: ring }} className="absolute -inset-9 animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-sand/25" />
              <motion.div style={{ borderRadius: radius, backgroundColor: fill }} className="relative size-full overflow-hidden">
                <motion.div style={{ x: innerX, y: innerY, scale: z }} className="flex size-full items-center">
                  <BuilderSkyline />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

function Mobile() {
  return (
    <section className="md:hidden">
      <div className="px-5 pb-6 pt-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">Builders</p>
        <h1 className="mt-2 font-serif text-[36px] leading-[1.05]">Top builders, one trusted desk</h1>
        <p className="mt-3 text-[15.5px] text-charcoal/70">Only RERA-registered projects from established builders.</p>
        <div className="mx-auto mt-6 max-w-[360px]">
          <BuilderSkyline />
        </div>
      </div>
      <div className="bg-charcoal px-5 py-10 text-limewash">
        <Intro />
        <ul className="mt-8 divide-y divide-limewash/10 border-y border-limewash/10">
          {PARTNERS.map((b, i) => (
            <li key={b.slug} className="py-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-sand">Builder {String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 font-serif text-[28px] leading-tight">{b.name}</p>
              <p className="mt-1 text-[13.5px] text-limewash/60">
                Since {b.since} · {b.hq} · {b.delivered} delivered · {b.ongoing} ongoing
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function BuildersStory() {
  const reduce = useReducedMotion();
  return (
    <>
      {reduce ? (
        <section className="hidden md:block">
          <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-8 py-12 md:grid-cols-[1fr_440px]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">Builders</p>
              <h1 className="mt-3 font-serif text-[52px] leading-[1.05]">Top builders, one trusted desk</h1>
              <p className="mt-4 text-[17px] text-charcoal/70">Only RERA-registered projects from established builders.</p>
            </div>
            <BuilderSkyline />
          </div>
        </section>
      ) : (
        <Desktop />
      )}
      <Mobile />
    </>
  );
}
