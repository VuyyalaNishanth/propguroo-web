"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { btn } from "@/components/ui/primitives";
import { IArrowRight } from "@/components/ui/Icons";
import { LOCALITIES } from "@/lib/data";
import { store } from "@/lib/store";

/**
 * 3. Onboarding — 4 animated slides (auto-advance every 4 s, swipe, Skip always visible),
 * then a 3-question setup (budget, type, areas) that personalises Home.
 * Animations are built in code here; the designer can swap in Lottie/Rive files later.
 */

const SLIDES = [
  { title: "Homes from Bangalore's leading builders", body: "Every listing is a RERA-registered builder project. No owner listings, no broker spam." },
  { title: "Hot Deals: 5–10% below market", body: "Ready homes left unsold in completed projects, negotiated down for you. See the builder price, our price and your saving." },
  { title: "Walk through before you visit", body: "Open the door, walk every room and check which way it faces, right on your phone." },
  { title: "One advisor, shortlist to keys", body: "Your PropGuroo advisor takes you from shortlist to site visit, loan, registration and keys, and works only for you." },
];

export default function WelcomeTour() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [setup, setSetup] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    if (setup || paused || reduce) return;
    const t = setTimeout(() => go(i + 1), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, setup, reduce]);

  const go = (n: number) => {
    if (n >= SLIDES.length) return setSetup(true);
    if (n < 0) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };

  const skip = () => {
    store.finishOnboarding();
    router.push("/home");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-sand">
      <div className="flex items-center justify-between px-6 pt-6 md:px-12 md:pt-8">
        <Logo size="sm" />
        <button type="button" onClick={skip} className="text-[15px] font-semibold text-charcoal hover:text-terracotta">
          Skip
        </button>
      </div>

      {setup ? (
        <Setup onDone={() => router.push("/home")} />
      ) : (
        <div className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col px-6 pb-8 md:grid md:grid-cols-2 md:items-center md:gap-12 md:px-12">
          <motion.div
            className="relative flex-1 md:h-[520px]"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragStart={() => setPaused(true)}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(i + 1);
              if (info.offset.x > 60) go(i - 1);
            }}
          >
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div key={i} className="absolute inset-0 grid place-items-center" initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.4 }}>
                {i === 0 && <SkylineArt />}
                {i === 1 && <PriceTagArt />}
                {i === 2 && <DoorGlideArt />}
                {i === 3 && <ExpertPathArt />}
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <div className="pt-6 md:pt-0">
            <div className="mb-6 flex items-center gap-2" role="tablist" aria-label="Slides">
              {SLIDES.map((_, k) => (
                <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} onClick={() => { setPaused(true); go(k); }} className="relative h-3">
                  <motion.span className="block h-3 rounded-full bg-mud/40" animate={{ width: k === i ? 52 : 12 }} transition={{ type: "spring", stiffness: 300, damping: 28 }} />
                  {k === i && !paused && !reduce && <motion.span className="absolute inset-y-0 left-0 rounded-full bg-mud" initial={{ width: 0 }} animate={{ width: 52 }} transition={{ duration: 4, ease: "linear" }} />}
                  {k === i && (paused || reduce) && <span className="absolute inset-0 rounded-full bg-mud" />}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                <h1 className="font-serif text-[38px] leading-[1.08] text-charcoal md:text-[52px]">{SLIDES[i].title}</h1>
                <p className="mt-4 max-w-md text-[17px] leading-relaxed text-charcoal/80">{SLIDES[i].body}</p>
              </motion.div>
            </AnimatePresence>
            <button type="button" onClick={() => { setPaused(true); go(i + 1); }} className={`${btn.primary} mt-8 h-14 w-full rounded-2xl text-[17px] md:w-64`}>
              {i === SLIDES.length - 1 ? "Set up my home feed" : "Next"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Slide 1: builder blocks fall into place on a skyline ---------- */
function SkylineArt() {
  const towers = [
    { x: 30, w: 50, h: 150 },
    { x: 90, w: 60, h: 220 },
    { x: 160, w: 46, h: 120 },
    { x: 214, w: 66, h: 260 },
    { x: 290, w: 50, h: 170 },
  ];
  return (
    <svg viewBox="0 0 370 330" className="h-full max-h-[440px] w-full" role="img" aria-label="Builder logos falling into place on a city skyline">
      <motion.circle cx="290" cy="80" r="46" fill="#F5F2EC" opacity="0.6" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.8 }} />
      {towers.map((t, k) => (
        <motion.g key={k} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.1 * k, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} style={{ originY: "310px" }}>
          <rect x={t.x} y={310 - t.h} width={t.w} height={t.h} rx="3" fill={k % 2 ? "#7A5C43" : "#8E8C87"} />
          {Array.from({ length: Math.floor(t.h / 26) }).map((_, r) => (
            <rect key={r} x={t.x + 10} y={322 - t.h + r * 26} width={t.w - 20} height="6" rx="2" fill="#F5F2EC" opacity="0.55" />
          ))}
        </motion.g>
      ))}
      {towers.map((t, k) => (
        <motion.g key={`b${k}`} initial={{ y: -260, rotate: -20, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ delay: 0.8 + k * 0.18, type: "spring", stiffness: 160, damping: 11 }}>
          <rect x={t.x + t.w / 2 - 20} y={310 - t.h - 46} width="40" height="40" rx="10" fill="#F5F2EC" stroke="#2B2A28" strokeOpacity="0.15" />
          <text x={t.x + t.w / 2} y={310 - t.h - 20} textAnchor="middle" className="fill-mud font-serif" fontSize="18">B</text>
        </motion.g>
      ))}
      <rect x="0" y="310" width="370" height="8" rx="4" fill="#2B2A28" />
    </svg>
  );
}

/* ---------- Slide 2: price tag counts down (sample screen 4) ---------- */
function PriceTagArt() {
  const [v, setV] = useState(1.8);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now() + 500;
    const tick = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1500));
      setV(1.8 - 0.14 * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="relative grid w-full place-items-center">
      <motion.div className="absolute size-[300px] rounded-full bg-limewash/45 md:size-[380px]" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7 }} />
      <motion.div initial={{ rotate: -14, y: 30, opacity: 0 }} animate={{ rotate: -4, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="relative w-[300px] rounded-[28px] bg-limewash p-7 shadow-lift md:w-[340px]">
        <motion.span initial={{ scale: 0, rotate: 0 }} animate={{ scale: 1, rotate: 8 }} transition={{ delay: 0.4, type: "spring" }} className="absolute -right-4 -top-5 rounded-full bg-terracotta px-4 py-2 text-[15px] font-bold text-white shadow-lg">
          Hot Deal
        </motion.span>
        <p className="text-sm font-bold tracking-[0.12em] text-charcoal/60">3 BHK · WHITEFIELD</p>
        <p className="mt-3 text-2xl text-charcoal/50 line-through tabular">₹1.80 Cr</p>
        <p className="mt-1 flex items-center gap-2 text-[42px] font-bold tabular">
          <motion.span className="text-2xl text-terracotta" animate={{ y: [0, 5, 0] }} transition={{ duration: 1, repeat: Infinity }}>↓</motion.span>₹{v.toFixed(2)} Cr
        </p>
        <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.1 }} className="mt-4 inline-block rounded-full bg-sage px-4 py-2 text-[15px] font-bold text-white">
          You save ₹14 L
        </motion.p>
      </motion.div>
    </div>
  );
}

/* ---------- Slide 3: camera glides through the door into the hall, then turns ---------- */
function DoorGlideArt() {
  return (
    <div className="relative aspect-[4/5] w-full max-w-[380px] overflow-hidden rounded-[28px] shadow-lift">
      <motion.div className="absolute inset-0" initial={{ scale: 1, x: 0 }} animate={{ scale: [1, 1.35, 1.35], x: ["0%", "0%", "-8%"] }} transition={{ duration: 3.6, times: [0, 0.6, 1], ease: "easeInOut" }}>
        <Image src="/images/hall-gallery.jpg" alt="" fill sizes="380px" className="object-cover" />
      </motion.div>
      {/* door frame that the camera passes through */}
      <motion.div className="absolute inset-0 border-[#5b4433]" initial={{ borderWidth: 60, opacity: 1 }} animate={{ borderWidth: 0, opacity: 0 }} transition={{ duration: 1.6, ease: "easeIn" }} />
      <motion.div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-4 py-2 text-sm font-medium text-white backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
        You are in the Hall · facing E
      </motion.div>
    </div>
  );
}

/* ---------- Slide 4: RM avatar walks the buyer from shortlist to keys ---------- */
function ExpertPathArt() {
  const stops = [
    { x: 40, y: 250, l: "Shortlist" },
    { x: 140, y: 170, l: "Site visit" },
    { x: 240, y: 210, l: "Loan" },
    { x: 320, y: 110, l: "Keys" },
  ];
  const d = "M40 250 C 80 180, 110 170, 140 170 S 210 220, 240 210 S 300 120, 320 110";
  return (
    <svg viewBox="0 0 370 320" className="h-full max-h-[440px] w-full" role="img" aria-label="Your advisor walks you from shortlist to keys">
      <motion.path d={d} stroke="#7A5C43" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, ease: "easeInOut" }} />
      {stops.map((s, k) => (
        <motion.g key={s.l} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 + k * 0.6, type: "spring" }} style={{ originX: `${s.x}px`, originY: `${s.y}px` }}>
          <circle cx={s.x} cy={s.y} r="14" fill={k === 3 ? "#C2633A" : "#F5F2EC"} stroke="#7A5C43" strokeWidth="2" />
          <text x={s.x} y={s.y + 36} textAnchor="middle" fontSize="14" className="fill-charcoal font-sans" fontWeight="600">{s.l}</text>
        </motion.g>
      ))}
      <motion.g initial={{ offsetDistance: "0%" }} animate={{ offsetDistance: "100%" }} transition={{ duration: 2.4, ease: "easeInOut" }} style={{ offsetPath: `path("${d}")`, offsetRotate: "0deg" }}>
        <circle cx="0" cy="-30" r="10" fill="#D8C3A5" />
        <rect x="-11" y="-20" width="22" height="26" rx="9" fill="#2B2A28" />
        <circle cx="0" cy="0" r="4" fill="#C2633A" />
      </motion.g>
    </svg>
  );
}

/* ---------- 3-question setup ---------- */
const BUDGET_OPTS = [
  { v: "0-100", l: "Under ₹1 Cr" },
  { v: "100-200", l: "₹1–2 Cr" },
  { v: "200-500", l: "₹2–5 Cr" },
  { v: "500-1000", l: "₹5–10 Cr" },
  { v: "1000-99999", l: "₹10 Cr +" },
];
const TYPE_OPTS = [
  { v: "plot", l: "Plot" },
  { v: "flat", l: "Flat" },
  { v: "villa", l: "Villa or duplex" },
];

function Setup({ onDone }: { onDone: () => void }) {
  const [budget, setBudget] = useState<string>();
  const [types, setTypes] = useState<string[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) => `h-11 rounded-full border px-5 text-[15px] transition active:scale-[0.97] ${on ? "border-charcoal bg-charcoal text-limewash" : "border-charcoal/20 bg-limewash/70 hover:border-charcoal/50"}`;
  const save = () => {
    store.finishOnboarding({ budget, types, areas });
    onDone();
  };
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-[640px] flex-1 px-6 pb-10 pt-8">
      <h1 className="font-serif text-[36px] leading-tight md:text-[46px]">Three quick questions</h1>
      <p className="mt-2 text-charcoal/75">We&apos;ll use these to pick homes for your feed. You can change them any time.</p>
      {[
        { q: "1. Your budget", body: BUDGET_OPTS.map((o) => <button key={o.v} type="button" aria-pressed={budget === o.v} onClick={() => setBudget(o.v)} className={chip(budget === o.v)}>{o.l}</button>) },
        { q: "2. What are you buying?", body: TYPE_OPTS.map((o) => <button key={o.v} type="button" aria-pressed={types.includes(o.v)} onClick={() => toggle(types, setTypes, o.v)} className={chip(types.includes(o.v))}>{o.l}</button>) },
        { q: "3. Preferred areas", body: LOCALITIES.map((o) => <button key={o.slug} type="button" aria-pressed={areas.includes(o.slug)} onClick={() => toggle(areas, setAreas, o.slug)} className={chip(areas.includes(o.slug))}>{o.name}</button>) },
      ].map((s, k) => (
        <motion.fieldset key={s.q} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.1 }} className="mt-8">
          <legend className="mb-3 font-semibold">{s.q}</legend>
          <div className="flex flex-wrap gap-2">{s.body}</div>
        </motion.fieldset>
      ))}
      <button type="button" onClick={save} className={`${btn.primary} mt-10 h-14 w-full rounded-2xl text-[17px]`}>
        Show my homes <IArrowRight size={18} />
      </button>
    </motion.div>
  );
}
