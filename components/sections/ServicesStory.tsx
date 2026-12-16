"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useRef, useState } from "react";
import { IArrowRight } from "@/components/ui/Icons";
import { SERVICES } from "@/lib/data";

/*
 * "One expert, start to keys" — a scroll story. The section pins to the screen and, as you scroll,
 * the PropGuroo expert (an original illustration: a young guy in a PropGuroo cap, terracotta bomber over a logo tee, joggers and sneakers) acts out
 * five services one by one. After the fifth the page carries on.
 */

const NAVY = "#0E182A";
const GOLD = "#A57B45";
const LIME = "#F5F2EC";
const SKIN = "#C68A5C";
const SKIN_SHADE = "#a8714a";
const HAIR = "#2B2A28";
const TERRA = "#C2633A";
const SAGE = "#6F8462";
const MUD = "#7A5C43";
const SAND = "#D8C3A5";
// the expert's outfit: terracotta bomber, ribbed trims, charcoal joggers
const JACKET = "#C2633A";
const JACKET_SHADE = "#a9532f";
const RIB = "#9c4b2a";
const JOGGER = "#3b3a37";

const ORDER = ["new-purchase", "resale", "home-loan", "legal-check", "interiors"] as const;
const STEPS = ORDER.map((slug) => SERVICES.find((s) => s.slug === slug)!);

// arm angles per step (0 = hanging down; right arm negative swings out toward the scene)
const RIGHT_ARM = [-100, -78, -55, -30, -140];
const LEFT_ARM = [10, 8, 14, 6, 12];

const ease = [0.22, 1, 0.36, 1] as const;
const pop = (d = 0) => ({
  initial: { opacity: 0, scale: 0.6, y: 14 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { delay: d, type: "spring" as const, stiffness: 260, damping: 20 } },
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.18 } },
});

export default function ServicesStory() {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)))));

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / STEPS.length;
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  };

  const s = STEPS[step];

  return (
    <section ref={ref} aria-labelledby="svc-story" className="relative mt-20 md:mt-28" style={{ height: `${STEPS.length * 75 + 60}vh` }}>
      <div className="sticky top-[68px] flex h-[calc(100svh-68px)] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-4 px-5 md:grid-cols-[0.95fr_1.05fr] md:gap-10 md:px-8">
          {/* text */}
          <div className="order-2 md:order-1">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">Services</p>
                <h2 id="svc-story" className="mt-2 font-serif text-[28px] leading-tight md:text-[40px]">
                  One expert, start to keys
                </h2>
              </div>
              <Link href="/services" className="group mb-1.5 inline-flex shrink-0 items-center gap-1 border-b border-terracotta pb-0.5 text-sm font-medium">
                All services <IArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="relative mt-6 min-h-[190px] md:mt-10 md:min-h-[250px]">
              <AnimatePresence mode="wait">
                <motion.div key={s.slug} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.35, ease }}>
                  <p className="tabular font-serif text-[15px] text-charcoal/50">
                    <span className="text-terracotta">0{step + 1}</span> / 0{STEPS.length}
                  </p>
                  <h3 className="mt-1 font-serif text-[32px] leading-tight md:text-[44px]">{s.title}</h3>
                  <p className="mt-3 max-w-[480px] text-[15px] leading-relaxed text-charcoal/75 md:text-[16.5px]">{s.does}</p>
                  <ol className="mt-5 hidden flex-wrap items-center gap-x-2 gap-y-2 md:flex" aria-label={`${s.title} journey`}>
                    {s.steps.slice(0, 5).map((t, i, arr) => (
                      <li key={t} className="flex items-center gap-2 text-[13px]">
                        <span className="rounded-full border border-charcoal/15 bg-white/70 px-3 py-1">{t}</span>
                        {i < arr.length - 1 && <span className="text-charcoal/30">→</span>}
                      </li>
                    ))}
                  </ol>
                  <Link href={`/services/${s.slug}`} className="group mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-terracotta">
                    Explore {s.title.toLowerCase()} <IArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* progress */}
            <ol className="mt-6 grid grid-cols-5 gap-2 md:mt-10" aria-label="Steps">
              {STEPS.map((x, i) => (
                <li key={x.slug}>
                  <button type="button" onClick={() => jump(i)} aria-current={i === step ? "step" : undefined} className="group w-full text-left">
                    <span className="block h-[3px] overflow-hidden rounded-full bg-charcoal/10">
                      <motion.span className="block h-full origin-left bg-terracotta" animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.45, ease }} />
                    </span>
                    <span className={`mt-2 hidden text-[12.5px] transition-colors md:block ${i === step ? "font-semibold text-charcoal" : "text-charcoal/50 group-hover:text-charcoal/80"}`}>{x.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* stage */}
          <div className="order-1 md:order-2">
            <Stage step={step} still={!!reduce} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- the stage: backdrop, scene per step, and the expert ---------------- */

function Stage({ step, still }: { step: number; still: boolean }) {
  return (
    <svg viewBox="0 0 480 450" className="mx-auto block h-auto max-h-[40svh] w-full md:max-h-[72svh]" role="img" aria-label={`PropGuroo expert: ${STEPS[step].title}`}>
      {/* backdrop */}
      <motion.circle cx="272" cy="236" r="186" fill="#efe4d4" initial={{ scale: 0.9, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease }} />
      <circle cx="272" cy="236" r="150" fill="none" stroke={SAND} strokeDasharray="2 7" strokeWidth="1.5" opacity="0.8" />
      <ellipse cx="272" cy="424" rx="205" ry="9" fill={HAIR} opacity="0.07" />

      <AnimatePresence mode="wait">
        <motion.g key={step}>{SCENES[step]}</motion.g>
      </AnimatePresence>

      <Expert step={step} still={still} />
    </svg>
  );
}

const SCENES: React.ReactNode[] = [
  /* 1. New purchase — a new home, booked */
  <g key="s1">
    <motion.g {...pop(0)}>
      <rect x="322" y="300" width="108" height="120" fill={LIME} stroke={HAIR} strokeOpacity="0.12" />
      <path d="M310 306 376 252l66 54z" fill={TERRA} />
      <rect x="364" y="352" width="26" height="68" rx="2" fill={MUD} />
      <circle cx="384" cy="388" r="2" fill={GOLD} />
      <rect x="334" y="322" width="22" height="20" fill="#e6ebe1" stroke={SAGE} strokeWidth="2" />
      <rect x="398" y="322" width="22" height="20" fill="#e6ebe1" stroke={SAGE} strokeWidth="2" />
    </motion.g>
    <motion.g {...pop(0.35)}>
      <line x1="430" y1="300" x2="438" y2="270" stroke={HAIR} strokeWidth="1.5" />
      <rect x="404" y="246" width="64" height="26" rx="13" fill={SAGE} />
      <text x="436" y="263" textAnchor="middle" className="font-sans" fontSize="12" fontWeight="700" fill="#fff">Booked</text>
    </motion.g>
    <Sparkles x={300} y={150} />
  </g>,

  /* 2. Resale — an existing home, title checked */
  <g key="s2">
    <motion.g {...pop(0)}>
      <rect x="320" y="222" width="112" height="198" fill={SAND} />
      <rect x="314" y="214" width="124" height="10" fill={MUD} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={336 + c * 50} y={240 + r * 46} width="30" height="30" fill={LIME} stroke={MUD} strokeWidth="2" />),
      )}
      <rect x="361" y="378" width="30" height="42" fill={MUD} />
    </motion.g>
    <motion.g {...pop(0.45)}>
      <circle cx="432" cy="206" r="20" fill={SAGE} />
      <path d="m422 206 7 7 13-14" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="378" y="166" width="100" height="22" rx="11" fill="#fff" />
      <text x="428" y="181" textAnchor="middle" className="font-sans" fontSize="11" fontWeight="700" fill={SAGE}>Title verified</text>
    </motion.g>
  </g>,

  /* 3. Home loan — a bank, a best-rate chart, coins */
  <g key="s3">
    <motion.g {...pop(0)}>
      <path d="M318 262 380 226l62 36z" fill={HAIR} />
      <rect x="322" y="262" width="116" height="10" fill={HAIR} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={332 + i * 28} y="276" width="12" height="96" fill={LIME} stroke={HAIR} strokeOpacity="0.2" />
      ))}
      <rect x="318" y="372" width="124" height="14" fill={HAIR} />
      <rect x="310" y="386" width="140" height="34" fill={SAND} />
      <text x="380" y="252" textAnchor="middle" className="font-serif" fontSize="15" fill={GOLD}>₹</text>
    </motion.g>
    <motion.g {...pop(0.3)}>
      {[20, 34, 26, 48].map((h, i) => (
        <motion.rect key={i} x={262 + i * 13} y={420 - h} width="9" height={h} rx="2" fill={i === 3 ? SAGE : SAND} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.4 + i * 0.1 }} style={{ originY: 1 }} />
      ))}
      <rect x="236" y="340" width="70" height="22" rx="11" fill={SAGE} />
      <text x="271" y="355" textAnchor="middle" className="font-sans" fontSize="11" fontWeight="700" fill="#fff">Best rate</text>
    </motion.g>
  </g>,

  /* 4. Legal check — the agreement, ticked and stamped */
  <g key="s4">
    <motion.g {...pop(0)}>
      <rect x="330" y="232" width="96" height="170" rx="4" fill="#fff" stroke={HAIR} strokeOpacity="0.12" />
      <rect x="342" y="246" width="50" height="6" rx="3" fill={HAIR} opacity="0.75" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="342" y={266 + i * 16} width={i % 2 ? 58 : 72} height="4" rx="2" fill={HAIR} opacity="0.15" />
      ))}
    </motion.g>
    <motion.g initial={{ opacity: 0, scale: 2.2, rotate: -30 }} animate={{ opacity: 1, scale: 1, rotate: -14, transition: { delay: 0.75, type: "spring", stiffness: 300, damping: 16 } }} exit={{ opacity: 0 }}>
      <circle cx="398" cy="366" r="26" fill="none" stroke={TERRA} strokeWidth="3.5" />
      <text x="398" y="371" textAnchor="middle" className="font-sans" fontSize="12" fontWeight="800" fill={TERRA} letterSpacing="1">CLEAR</text>
    </motion.g>
  </g>,

  /* 5. Interiors — painting the wall, then the room fills in */
  <g key="s5">
    <motion.rect x="276" y="52" width="40" height="150" fill={SAGE} opacity="0.55" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease }} style={{ originY: 0 }} />
    <motion.g {...pop(0.2)}>
      <rect x="352" y="226" width="62" height="46" fill={LIME} stroke={GOLD} strokeWidth="4" />
      <path d="M358 266 374 246l12 12 9-8 13 16z" fill={SAGE} />
      <circle cx="400" cy="240" r="5" fill={TERRA} />
    </motion.g>
    <motion.g {...pop(0.4)}>
      <rect x="318" y="350" width="124" height="44" rx="12" fill={TERRA} />
      <rect x="310" y="338" width="20" height="62" rx="9" fill="#a9532f" />
      <rect x="430" y="338" width="20" height="62" rx="9" fill="#a9532f" />
      <rect x="330" y="330" width="46" height="30" rx="9" fill="#d07650" />
      <rect x="384" y="330" width="46" height="30" rx="9" fill="#d07650" />
      <rect x="322" y="400" width="6" height="20" fill={MUD} />
      <rect x="432" y="400" width="6" height="20" fill={MUD} />
    </motion.g>
    <motion.g {...pop(0.6)}>
      <path d="M276 420h22l-4-30h-14z" fill={MUD} />
      <path d="M287 392c-12-10-14-26-4-34 2 12 8 18 4 34zm0 0c10-12 24-14 30-6-10 2-18 8-30 6z" fill={SAGE} />
    </motion.g>
  </g>,
];

function Sparkles({ x, y }: { x: number; y: number }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ delay: 0.5, duration: 1.4, repeat: Infinity, repeatDelay: 1.2 }}>
      <path d={`M${x} ${y - 8}v16M${x - 8} ${y}h16`} stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
      <path d={`M${x + 26} ${y + 20}v10M${x + 21} ${y + 25}h10`} stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
    </motion.g>
  );
}

/* ---------------- the PropGuroo expert ---------------- */

function Expert({ step, still }: { step: number; still: boolean }) {
  const idle = still ? {} : { animate: { y: [0, -3, 0] }, transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" as const } };
  const arm = { type: "spring" as const, stiffness: 120, damping: 16 };
  return (
    <motion.g {...idle}>
      {/* joggers, white socks, chunky sneakers */}
      <path d="M127 298 125 394h21l5-96z" fill={JOGGER} />
      <path d="M150 300 154 394h21l-3-96z" fill={JOGGER} />
      <path d="M137 304l-2 86" stroke="#4a4844" strokeWidth="1.2" />
      <rect x="124" y="388" width="23" height="8" rx="3" fill="#2f2e2b" />
      <rect x="153" y="388" width="23" height="8" rx="3" fill="#2f2e2b" />
      <rect x="126" y="395" width="19" height="7" fill={LIME} />
      <rect x="155" y="395" width="19" height="7" fill={LIME} />
      {[112, 150].map((x) => (
        <g key={x}>
          <path d={`M${x + 4} 402h24c8 0 14 5 14 11v1H${x}v-6c0-3 2-6 4-6z`} fill="#ffffff" stroke="#d9d2c7" strokeWidth="1.2" />
          <rect x={x} y="412" width="42" height="6" rx="3" fill="#c9a27a" />
          <path d={`M${x + 10} 408q9-5 20 1`} stroke={TERRA} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      ))}

      {/* left arm (behind the body a little) */}
      <g transform="translate(108 182)">
        <motion.g animate={{ rotate: LEFT_ARM[step] }} transition={arm}>
          <circle r="150" fill="transparent" />
          <rect x="-13" y="-4" width="26" height="110" rx="13" fill={JACKET_SHADE} />
          <rect x="-11" y="98" width="22" height="10" rx="4" fill={RIB} />
          <circle cy="118" r="11" fill={SKIN} />
        </motion.g>
      </g>

      {/* torso: open bomber jacket over a white PropGuroo tee */}
      <path d="M102 192c2-16 10-22 22-24h52c12 2 20 8 22 24l-6 104h-84z" fill={JACKET} />
      <path d="M134 170h32l-3 124h-26z" fill="#ffffff" />
      <path d="M134 170q16 10 32 0" stroke="#e5ded2" strokeWidth="3" fill="none" />
      {/* jacket fronts + zips */}
      <path d="M124 170 134 170 137 296 112 296z" fill={JACKET} />
      <path d="M176 170 166 170 163 296 188 296z" fill={JACKET} />
      <path d="M136 176l2 118M164 176l-2 118" stroke="#8e4527" strokeWidth="1.6" strokeDasharray="2 2" />
      {/* ribbed collar + hem */}
      <path d="M124 170c6-8 46-8 52 0l-6 6c-10-6-30-6-40 0z" fill={RIB} />
      <rect x="106" y="288" width="88" height="12" rx="4" fill={RIB} />
      <path d="M112 291v6M118 291v6M124 291v6M176 291v6M182 291v6M188 291v6" stroke="#7f3d22" strokeWidth="1" />
      {/* PropGuroo on the tee */}
      <g transform="translate(139 200) scale(0.36)">
        <path d="M6 27 32 6l26 21" stroke={NAVY} strokeWidth="6" strokeLinecap="square" fill="none" />
        <circle cx="40" cy="44" r="12" stroke={GOLD} strokeWidth="5.5" fill="none" />
        <circle cx="21" cy="44" r="12" stroke={NAVY} strokeWidth="5.5" fill="none" />
        <path d="M33.1 53.8A12 12 0 0 1 28.7 48.1" stroke={GOLD} strokeWidth="5.5" fill="none" />
      </g>

      {/* neck, headphones resting on it, head with a cap */}
      <rect x="141" y="148" width="18" height="24" rx="7" fill={SKIN_SHADE} />
      <path d="M127 160c2 16 44 16 46 0" stroke={HAIR} strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="120" y="152" width="11" height="16" rx="5" fill={HAIR} />
      <rect x="169" y="152" width="11" height="16" rx="5" fill={HAIR} />
      <circle cx="125.5" cy="160" r="2.4" fill={GOLD} />
      <circle cx="174.5" cy="160" r="2.4" fill={GOLD} />
      <motion.g animate={{ rotate: step === 4 ? -6 : 4 }} transition={arm}>
        <circle cx="150" cy="160" r="95" fill="transparent" />
        <circle cx="121" cy="128" r="7" fill={SKIN_SHADE} />
        <circle cx="179" cy="128" r="7" fill={SKIN_SHADE} />
        <ellipse cx="150" cy="124" rx="30" ry="34" fill={SKIN} />
        {/* short fade at the temples */}
        <path d="M120 104c0 10 1 18 4 24l3-2c-2-8-2-14-1-22zM180 104c0 10-1 18-4 24l-3-2c2-8 2-14 1-22z" fill={HAIR} />
        {/* cap: dome, logo, button, curved brim */}
        <path d="M118 106c-1-24 14-38 32-38s33 14 32 38z" fill={NAVY} />
        <path d="M150 68v38" stroke="#22314f" strokeWidth="1.4" />
        <circle cx="150" cy="69" r="3" fill={GOLD} />
        <g transform="translate(141 80) scale(0.3)">
          <path d="M6 27 32 6l26 21" stroke={LIME} strokeWidth="6" strokeLinecap="square" fill="none" />
          <circle cx="40" cy="44" r="12" stroke={GOLD} strokeWidth="5.5" fill="none" />
          <circle cx="21" cy="44" r="12" stroke={LIME} strokeWidth="5.5" fill="none" />
        </g>
        <path d="M118 103c20 6 46 6 64-2 10-2 18 1 20 6-26 10-64 10-84 1z" fill="#16223b" />
        <path d="M120 106c22 5 46 5 62-1" stroke="#2a3a5c" strokeWidth="1.2" fill="none" />
        <path d="M134 112q7-3 14 0M154 112q7-3 14 0" stroke={HAIR} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {/* eyes look toward the scene; blink */}
        <motion.g animate={still ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }} transition={{ duration: 4, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity }}>
          <motion.g animate={{ x: step === 3 ? 1.5 : 2.5, y: step === 4 ? -1.5 : 0 }} transition={arm}>
            <circle cx="141" cy="121" r="3.3" fill={HAIR} />
            <circle cx="161" cy="121" r="3.3" fill={HAIR} />
          </motion.g>
        </motion.g>
        <path d="M151 125q4 8-2 10" stroke={SKIN_SHADE} strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* easy grin */}
        <path d="M138 139q12 10 24-1" stroke="#6b3424" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M141 140q9 5 18 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* light stubble */}
        <path d="M124 134q4 16 26 22 22-6 26-22-4 26-26 26-22 0-26-26z" fill={HAIR} opacity="0.22" />
      </motion.g>

      {/* right arm with the step's prop; the prop counter-rotates so it stays upright */}
      <g transform="translate(192 182)">
        <motion.g animate={{ rotate: RIGHT_ARM[step] }} transition={arm}>
          <circle r="230" fill="transparent" />
          <rect x="-13" y="-4" width="26" height="110" rx="13" fill={JACKET} />
          <rect x="-11" y="98" width="22" height="10" rx="4" fill={RIB} />
          <g transform="translate(0 118)">
            <motion.g animate={{ rotate: -RIGHT_ARM[step] }} transition={arm}>
              <circle r="90" fill="transparent" />
              <AnimatePresence mode="wait">
                <motion.g key={step} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} transition={{ duration: 0.25 }}>
                  <circle r="80" fill="transparent" />
                  {PROPS[step]}
                </motion.g>
              </AnimatePresence>
            </motion.g>
          </g>
          <circle cy="118" r="11" fill={SKIN} />
        </motion.g>
      </g>
    </motion.g>
  );
}

/* props held in the right hand; the hand is at (0,0) */
const PROPS: React.ReactNode[] = [
  // key with a PropGuroo tag
  <g key="p1">
    <circle cy="-16" r="9" stroke={GOLD} strokeWidth="4.5" fill="none" />
    <rect x="-2.5" y="-64" width="5" height="40" rx="2" fill={GOLD} />
    <rect x="2.5" y="-60" width="8" height="5" fill={GOLD} />
    <rect x="2.5" y="-50" width="6" height="5" fill={GOLD} />
    <path d="M6 4q10 6 14 14" stroke={HAIR} strokeWidth="1.2" fill="none" />
    <g transform="rotate(-8 40 26)">
      <rect x="16" y="16" width="58" height="22" rx="5" fill={LIME} stroke={GOLD} strokeWidth="1.5" />
      <text x="45" y="31" textAnchor="middle" className="font-brand" fontSize="10" fontWeight="700" fill={NAVY}>
        PropGur<tspan fill={GOLD}>oo</tspan>
      </text>
    </g>
  </g>,
  // magnifying glass
  <g key="p2">
    <path d="M0 0 16-24" stroke="#4a2f1e" strokeWidth="7" strokeLinecap="round" />
    <circle cx="28" cy="-42" r="18" fill="#fff" fillOpacity="0.45" stroke={HAIR} strokeWidth="5" />
    <path d="M18-48q6-8 14-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
  </g>,
  // PropGuroo card
  <g key="p3" transform="rotate(-10)">
    <rect x="-8" y="-46" width="66" height="42" rx="6" fill={NAVY} />
    <rect x="0" y="-38" width="12" height="9" rx="2" fill={GOLD} />
    <text x="0" y="-12" className="font-brand" fontSize="10" fontWeight="700" fill={LIME}>
      PropGur<tspan fill={GOLD}>oo</tspan>
    </text>
  </g>,
  // clipboard with ticks
  <g key="p4">
    <rect x="-12" y="-74" width="52" height="68" rx="5" fill={MUD} />
    <rect x="-7" y="-66" width="42" height="56" rx="2" fill="#fff" />
    <rect x="6" y="-78" width="16" height="9" rx="2.5" fill={GOLD} />
    <text x="14" y="-56" textAnchor="middle" className="font-brand" fontSize="6.5" fontWeight="700" fill={NAVY}>
      PropGur<tspan fill={GOLD}>oo</tspan>
    </text>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <motion.path d={`M-2 ${-44 + i * 12}l3 3 5-6`} stroke={SAGE} strokeWidth="2.2" fill="none" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3 + i * 0.25, duration: 0.3 }} />
        <rect x="10" y={-44 + i * 12} width={i === 1 ? 16 : 20} height="3" rx="1.5" fill={HAIR} opacity="0.2" />
      </g>
    ))}
  </g>,
  // paint roller
  <g key="p5">
    <path d="M0 0v-30h20v-10" stroke="#4a2f1e" strokeWidth="5" strokeLinejoin="round" fill="none" />
    <rect x="-2" y="-56" width="44" height="16" rx="8" fill={SAGE} />
    <rect x="-2" y="-56" width="44" height="5" rx="2.5" fill="#fff" opacity="0.25" />
  </g>,
];
