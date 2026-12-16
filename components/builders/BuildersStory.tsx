"use client";

import Link from "next/link";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useRef, useState } from "react";
import BuilderSpinWheel, { SEGMENT_DEG } from "./BuilderSpinWheel";
import { useLead } from "@/components/leads/LeadProvider";
import { IArrowRight, IPhone } from "@/components/ui/Icons";
import { BUILDERS, liveProjects, type Builder } from "@/lib/builders";

/*
 * /builders opening (Bhargav's sketch, 16 Dec 2026):
 *  1. the builders' towers stand as a normal skyline, heading on the left
 *  2. scrolling bends the skyline round into one ring: towers seen from above, PropGuroo hub in the middle
 *  3. "Tap to spin": the ring spins and stops with one builder under the pointer; their card shows,
 *     with a link to the builder's page (properties, about, reviews and feedback, excellence)
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const BEND_FROM = 0.06;
const BEND_TO = 0.62;

function Heading() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">Builders</p>
      <h1 className="mt-2 font-serif text-[34px] leading-[1.05] md:mt-3 md:text-[46px] lg:text-[60px]">
        Bangalore&apos;s leading builders,
        <br />
        compared for you
      </h1>
      <p className="mt-3 max-w-[400px] text-[15px] leading-relaxed text-charcoal/70 md:mt-4 md:text-[17px]">Only RERA-registered projects from established builders, with an advisor who works for you, not for them.</p>
      <motion.p
        className="mt-6 hidden items-center gap-2 text-[13px] font-medium text-charcoal/50 md:inline-flex md:mt-10"
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <IArrowRight size={14} className="rotate-90" /> Scroll to meet them
      </motion.p>
    </>
  );
}

function SpinPrompt({ onPick }: { onPick: (i: number) => void }) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">Our builder network</p>
      <h2 className="mt-2 font-serif text-[32px] leading-[1.05] md:mt-3 md:text-[44px] lg:text-[52px]">
        {BUILDERS.length} builders.
        <br />
        <span className="italic text-terracotta">One</span> desk.
      </h2>
      <p className="mt-3 max-w-[420px] text-[15px] leading-relaxed text-charcoal/70 md:mt-4 md:text-[16px]">Tap to spin the wheel and land on a builder, or pick one below.</p>
      <div className="mt-4 flex flex-wrap gap-2 md:mt-6">
        {BUILDERS.map((b, i) => (
          <button
            key={b.slug}
            type="button"
            onClick={() => onPick(i)}
            className="inline-flex items-center gap-2 rounded-full border border-charcoal/15 bg-white/60 py-1 pl-1 pr-3 text-[13px] font-medium text-charcoal transition hover:border-terracotta"
          >
            <span className="grid size-6 place-items-center rounded-full text-[9.5px] font-bold text-white" style={{ background: b.tone }}>
              {b.mono}
            </span>
            {b.name}
          </button>
        ))}
      </div>
    </>
  );
}

function BuilderCard({ b, i }: { b: Builder; i: number }) {
  const open = useLead();
  const live = liveProjects(b).length;
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
        Builder {String(i + 1).padStart(2, "0")} / {String(BUILDERS.length).padStart(2, "0")}
      </p>
      <h2 className="mt-2 font-serif text-[36px] leading-none md:mt-3 md:text-[48px] lg:text-[58px]">{b.name}</h2>
      <dl className="mt-4 grid max-w-[420px] grid-cols-4 gap-3 border-y border-charcoal/10 py-3 md:mt-6 md:py-4">
        {[
          ["Since", b.since],
          ["Based in", b.hq],
          ["Delivered", b.delivered],
          ["Ongoing", b.ongoing],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[10.5px] uppercase tracking-wider text-charcoal/45">{k}</dt>
            <dd className="mt-1 font-serif text-[16px] md:text-[18px]">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-3 md:mt-6">
        <Link href={`/builders/${b.slug}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-white transition hover:bg-terracotta-dark">
          View {b.name} <IArrowRight size={15} />
        </Link>
        <button type="button" onClick={() => open({ kind: "callback" })} className="inline-flex h-11 items-center gap-2 rounded-full border border-charcoal/70 px-4 text-sm font-semibold transition hover:bg-charcoal hover:text-limewash">
          <IPhone size={15} /> Ask about {b.name}
        </button>
      </div>
      <p className="mt-3 text-[13px] text-charcoal/55">
        {live ? `${live} live project${live > 1 ? "s" : ""}` : "Listings coming soon"} · Properties, about, reviews and awards on their page
      </p>
    </>
  );
}

/**
 * The ring's turn, eased out as the ring opens back into a skyline: the shortest way back to 0°,
 * so scrolling up always returns the towers upright, in their original order.
 */
function unwind(spin: number, bend: number) {
  const k = Math.min(1, Math.max(0, (bend - 0.6) / 0.4));
  const short = ((((spin % 360) + 540) % 360) - 180); // −180 … 180
  return short * k * k * (3 - 2 * k);
}

function Story() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const [bend, setBend] = useState(reduce ? 1 : 0);
  const [selected, setSelected] = useState(-1);
  useMotionValueEvent(p, "change", (v) => {
    if (reduce) return;
    const b = Math.min(1, Math.max(0, (v - BEND_FROM) / (BEND_TO - BEND_FROM)));
    setBend((prev) => (Math.abs(prev - b) < 0.002 && b !== 0 && b !== 1 ? prev : b));
    // scrolling back up past the wheel: let go of the chosen builder so the heading returns
    if (b < 0.5) setSelected(-1);
  });

  const spinMV = useMotionValue(0);
  const [spin, setSpin] = useState(0);
  useMotionValueEvent(spinMV, "change", setSpin);
  const [spinning, setSpinning] = useState(false);
  const ready = bend >= 0.98;

  const spinTo = (target?: number) => {
    if (!ready || spinning) return;
    const n = BUILDERS.length;
    let pick = target ?? Math.floor(Math.random() * n);
    if (target === undefined && pick === selected) pick = (pick + 1 + Math.floor(Math.random() * (n - 1))) % n;
    const cur = ((((spinMV.get() % 360) + 540) % 360) - 180);
    spinMV.set(cur);
    // builder `pick` sits at pick × 72° on the ring; turn so it ends under the pointer at 12 o'clock
    const rest = ((((-pick * SEGMENT_DEG - cur) % 360) + 360) % 360) || 360;
    const turns = reduce ? 0 : target !== undefined ? 1 : 4;
    setSpinning(true);
    setSelected(-1);
    animate(spinMV, cur + turns * 360 + rest, {
      duration: reduce ? 0 : target !== undefined ? 2.2 : 4.2,
      ease: [0.12, 0.75, 0.2, 1],
      onComplete: () => {
        setSpinning(false);
        setSelected(pick);
      },
    });
  };

  const phase = selected >= 0 ? "card" : bend < 0.5 ? "heading" : "prompt";

  return (
    <section ref={ref} className="relative -mt-px" style={{ height: reduce ? "auto" : "250vh" }}>
      <div className={`${reduce ? "" : "sticky"} top-[68px] h-[calc(100svh-68px)] overflow-hidden`}>
        <div className="mx-auto grid h-full max-w-[1200px] grid-rows-[auto_1fr] items-center gap-2 px-5 pb-24 pt-4 md:grid-cols-[1fr_1.1fr] md:grid-rows-1 md:gap-8 md:px-8 md:pb-6 md:pt-0">
          {/* left: heading → spin prompt → builder card */}
          <div className="min-h-[205px] md:min-h-0">
            <AnimatePresence mode="wait">
              <motion.div key={phase + selected} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: EASE }}>
                {phase === "heading" ? <Heading /> : phase === "prompt" ? <SpinPrompt onPick={(i) => spinTo(i)} /> : <BuilderCard b={BUILDERS[selected]} i={selected} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* right: the wheel */}
          <div className="flex h-full min-h-0 flex-col items-center justify-center">
            <button
              type="button"
              onClick={() => spinTo()}
              disabled={!ready || spinning}
              aria-label="Spin the builders wheel"
              className="relative aspect-square h-auto max-h-full w-full max-w-[min(100%,560px)] cursor-pointer disabled:cursor-default"
            >
              <BuilderSpinWheel bend={bend} spin={unwind(spin, bend)} selected={selected} />
            </button>
            <motion.button
              type="button"
              onClick={() => spinTo()}
              disabled={!ready || spinning}
              animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 10 }}
              transition={{ duration: 0.4 }}
              className="mt-2 inline-flex h-11 items-center gap-2 rounded-full bg-charcoal px-6 text-sm font-semibold uppercase tracking-[0.14em] text-limewash shadow-soft transition hover:bg-terracotta disabled:opacity-60"
            >
              {spinning ? "Spinning…" : selected >= 0 ? "Spin again" : "Tap to spin"}
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function BuildersStory() {
  return <Story />;
}
