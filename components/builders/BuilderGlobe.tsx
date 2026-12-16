"use client";

import { AnimatePresence, motion, useAnimationFrame, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { IClose } from "@/components/ui/Icons";
import { useLead } from "@/components/leads/LeadProvider";
import { BUILDERS, liveProjects, type Builder } from "@/lib/builders";

const TILT = (-12 * Math.PI) / 180;
const TAU = Math.PI * 2;

/** One longitude line: its width follows the spin, so the globe looks like it turns. */
function Meridian({ a, phase, r }: { a: MotionValue<number>; phase: number; r: number }) {
  const rx = useTransform(a, (v) => Math.abs(Math.cos(v * 1.6 + phase)) * r);
  return <motion.ellipse cx={0} cy={0} rx={rx} ry={r} fill="none" stroke="#F5F2EC" strokeOpacity={0.28} strokeWidth={1.2} />;
}

function Badge({ b, i, a, rx, ry, active, onPick, compact }: { b: Builder; i: number; a: MotionValue<number>; rx: number; ry: number; active: boolean; onPick: () => void; compact: boolean }) {
  const t = (v: number) => v + (TAU * i) / BUILDERS.length;
  const pos = (v: number) => {
    const x0 = rx * Math.cos(t(v));
    const y0 = ry * Math.sin(t(v));
    return { x: x0 * Math.cos(TILT) - y0 * Math.sin(TILT), y: x0 * Math.sin(TILT) + y0 * Math.cos(TILT), depth: Math.sin(t(v)) };
  };
  const x = useTransform(a, (v) => pos(v).x);
  const y = useTransform(a, (v) => pos(v).y);
  const scale = useTransform(a, (v) => 0.78 + 0.22 * ((pos(v).depth + 1) / 2));
  const opacity = useTransform(a, (v) => 0.55 + 0.45 * ((pos(v).depth + 1) / 2));
  const zIndex = useTransform(a, (v) => (active ? 40 : pos(v).depth > -0.15 ? 30 : 5));

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPick();
      }}
      aria-pressed={active}
      aria-label={b.soon ? "More builders coming soon" : `${b.name}: show details`}
      style={{ x, y, scale, opacity, zIndex }}
      className={`absolute left-1/2 top-1/2 flex items-center gap-2 rounded-full pl-1.5 text-left font-semibold ${compact ? "-ml-[56px] -mt-[18px] h-9 w-[112px] pr-2.5 text-[12px]" : "-ml-[78px] -mt-[22px] h-11 w-[156px] pr-4 text-[13.5px]"} shadow-[0_10px_30px_-12px_rgb(43_42_40/0.45)] transition-colors ${
        b.soon ? "border border-dashed border-charcoal/25 bg-limewash/90 text-charcoal/55" : "bg-white text-charcoal"
      } ${active ? "ring-2 ring-terracotta" : "hover:ring-2 hover:ring-terracotta/50"}`}
    >
      <span className={`grid shrink-0 ${compact ? "size-6 text-[9.5px]" : "size-8 text-[11px]"} place-items-center rounded-full font-bold tracking-wide text-limewash`} style={{ background: b.soon ? "#D8C3A5" : b.tone }}>
        {b.mono}
      </span>
      <span className="truncate">{compact && b.soon ? "Soon" : b.name}</span>
    </motion.button>
  );
}

function Card({ b, onClose }: { b: Builder; onClose: () => void }) {
  const open = useLead();
  const live = liveProjects(b);
  return (
    <motion.div
      role="dialog"
      aria-label={b.soon ? "More builders" : b.name}
      initial={{ opacity: 0, y: 14, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="absolute left-1/2 top-1/2 z-50 w-[min(300px,calc(100%-24px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 text-charcoal shadow-[0_30px_80px_-24px_rgb(43_42_40/0.55)]"
    >
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-charcoal/60 hover:bg-charcoal/5">
        <IClose size={16} />
      </button>
      {b.soon ? (
        <>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">Onboarding</p>
          <h3 className="mt-1 font-serif text-[22px]">More builders soon</h3>
          <p className="mt-2 text-sm text-charcoal/70">New builder profiles appear here as each partnership is confirmed.</p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 pr-8">
            <span className="grid size-11 shrink-0 place-items-center rounded-full text-[13px] font-bold text-limewash" style={{ background: b.tone }}>
              {b.mono}
            </span>
            <div>
              <h3 className="font-serif text-[22px] leading-tight">{b.name}</h3>
              <p className="text-xs text-charcoal/60">RERA-registered projects only</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {[
              ["Since", b.since],
              ["Head office", b.hq],
              ["Delivered", `${b.delivered} projects`],
              ["Ongoing", `${b.ongoing} projects`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] uppercase tracking-wider text-charcoal/50">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 rounded-lg bg-sand-soft px-3 py-2 text-[13px] text-charcoal/80">
            {live.length ? `${live.length} live project${live.length > 1 ? "s" : ""} on PropGuroo` : "Listings coming soon on PropGuroo"}
          </p>
          <button type="button" onClick={() => open({ kind: "callback" })} className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-terracotta text-sm font-semibold text-white transition hover:bg-terracotta-dark">
            Ask an advisor about {b.name}
          </button>
        </>
      )}
    </motion.div>
  );
}

export default function BuilderGlobe() {
  const reduce = useReducedMotion();
  const a = useMotionValue(0.4);
  const [picked, setPicked] = useState<number | null>(null);
  const [hover, setHover] = useState(false);
  const [w, setW] = useState(1000);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (picked === null) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPicked(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [picked]);

  useAnimationFrame((_, dt) => {
    if (reduce || picked !== null || hover) return;
    a.set(a.get() + Math.min(dt, 50) * 0.00022);
  });

  const phone = w < 640;
  const R = phone ? 86 : 170; // globe radius
  const rx = phone ? Math.max(90, w / 2 - 58) : Math.min(w / 2 - 90, 400);
  const ry = phone ? 185 : 120;
  const H = phone ? 520 : 470;

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-sand-soft to-limewash px-5 py-8 md:px-10 md:py-10">
      <div ref={stage} className="relative mx-auto" style={{ height: H }} onClick={() => setPicked(null)} onMouseLeave={() => setHover(false)}>
        {/* orbit path */}
        <svg aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 overflow-visible" width="0" height="0">
          <ellipse cx="0" cy="0" rx={rx} ry={ry} transform={`rotate(${(TILT * 180) / Math.PI})`} fill="none" stroke="#7A5C43" strokeOpacity="0.25" strokeDasharray="4 7" />
        </svg>

        {/* globe */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2" style={{ width: R * 2, height: R * 2 }}>
          {!reduce &&
            [0, 1].map((k) => (
              <motion.span
                key={k}
                className="absolute inset-0 rounded-full border border-terracotta/30"
                animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, delay: k * 1.6, ease: "easeOut" }}
              />
            ))}
          <svg viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className="absolute inset-0 size-full" aria-hidden>
            <defs>
              <radialGradient id="globe-fill" cx="0.36" cy="0.32" r="0.75">
                <stop offset="0" stopColor="#8fa382" />
                <stop offset="0.55" stopColor="#6F8462" />
                <stop offset="1" stopColor="#3f4d37" />
              </radialGradient>
              <clipPath id="globe-clip">
                <circle r={R} />
              </clipPath>
            </defs>
            <circle r={R} fill="url(#globe-fill)" />
            <g clipPath="url(#globe-clip)">
              {/* latitude lines */}
              {[-0.66, -0.33, 0, 0.33, 0.66].map((f) => (
                <ellipse key={f} cx={0} cy={f * R} rx={Math.sqrt(1 - f * f) * R} ry={R * 0.08 * Math.sqrt(1 - f * f)} fill="none" stroke="#F5F2EC" strokeOpacity="0.22" strokeWidth="1.2" />
              ))}
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <Meridian key={k} a={a} phase={(k * Math.PI) / 6} r={R} />
              ))}
              {/* soft highlight */}
              <ellipse cx={-R * 0.35} cy={-R * 0.4} rx={R * 0.45} ry={R * 0.3} fill="#F5F2EC" opacity="0.12" />
            </g>
            <circle r={R} fill="none" stroke="#2B2A28" strokeOpacity="0.12" strokeWidth="2" />
          </svg>
          {/* PropGuroo in the centre */}
          <div className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-limewash shadow-[0_14px_40px_-12px_rgb(43_42_40/0.6)]" style={{ width: R * 0.95, height: R * 0.95 }}>
            <div className="flex flex-col items-center">
              <LogoMark size={phone ? 44 : 64} />
              <span className="mt-1 font-brand font-semibold text-[#0E182A]" style={{ fontSize: phone ? 14 : 19 }}>
                PropGur<span className="text-[#A57B45]">oo</span>
              </span>
            </div>
          </div>
        </div>

        {/* builders in orbit */}
        <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          {BUILDERS.map((b, i) => (
            <Badge
              key={b.slug}
              b={b}
              i={i}
              a={a}
              rx={rx}
              ry={ry}
              active={picked === i}
              onPick={() => setPicked(picked === i ? null : i)}
              compact={phone}
            />
          ))}
        </div>

        <AnimatePresence>{picked !== null && <Card key={picked} b={BUILDERS[picked]} onClose={() => setPicked(null)} />}</AnimatePresence>
      </div>
    </section>
  );
}
