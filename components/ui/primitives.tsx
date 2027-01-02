"use client";

import Image from "next/image";
import { AnimatePresence, motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toggleLike } from "@/lib/api";
import { useStore } from "@/lib/store";
import { IClose, IHeart } from "./Icons";

export { btn } from "./btn";

/* ---------- Scroll reveal (fade + rise) ---------- */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "section" | "li";
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </M>
  );
}

export const stagger: Variants = { show: { transition: { staggerChildren: 0.07 } } };
export const rise: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

/* ---------- Band: a full-width section with its own background tone ----------
 * Pages alternate tones (cream → navy → white → sand …) so scrolling has rhythm.
 * Padding is tight on purpose: sections should feel full, not spaced out. */
export type BandTone = "cream" | "white" | "sand" | "navy" | "ink";
export function Band({
  tone = "cream",
  children,
  className = "",
  inner = "",
  id,
  bleed,
  ...rest
}: {
  tone?: BandTone;
  children: ReactNode;
  className?: string;
  /** classes for the centred container */
  inner?: string;
  id?: string;
  /** no centred container (full-width content) */
  bleed?: boolean;
  "aria-labelledby"?: string;
}) {
  if (bleed)
    return (
      <div id={id} className={`band-${tone} py-10 md:py-14 ${className}`}>
        {children}
      </div>
    );
  return (
    <section id={id} className={`band-${tone} py-10 md:py-14 ${className}`} {...rest}>
      <div className={`mx-auto max-w-[1200px] px-5 md:px-8 ${inner}`}>{children}</div>
    </section>
  );
}

/** Small gold/terracotta label above a heading. On dark bands it turns gold. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta [.band-navy_&]:text-gold [.band-ink_&]:text-gold ${className}`}>{children}</p>;
}

/* ---------- Section heading ---------- */
export function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Reveal className="mb-5 flex flex-wrap items-end justify-between gap-4 md:mb-6">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="font-serif text-[28px] leading-tight text-charcoal md:text-[34px]">{title}</h2>
      </div>
      {action}
    </Reveal>
  );
}

/* ---------- Property image (photo, or a drawn plot layout for plotted sites) ---------- */
export function PropertyImage({
  src,
  alt,
  sizes,
  priority,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (src === "plot") return <PlotArt className={className} label={alt} />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
}

export function PlotArt({ className = "", label }: { className?: string; label: string }) {
  const plots = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      const sold = (r * 7 + c * 3) % 5 === 0;
      plots.push(
        <rect key={`${r}-${c}`} x={30 + c * 56} y={(r < 2 ? 24 : 136) + (r % 2) * 46} width="50" height="40" rx="3" fill={sold ? "#C9B99F" : "#E9DFCF"} stroke="#B6A587" strokeWidth="1" />
      );
    }
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className={`absolute inset-0 h-full w-full bg-[#DCE5D2] ${className}`}>
      <rect x="0" y="118" width="400" height="14" fill="#B9B4AA" />
      <rect x="370" y="0" width="14" height="250" fill="#B9B4AA" />
      {plots}
      {[60, 150, 240, 330].map((x) => (
        <circle key={x} cx={x} cy="125" r="7" fill="#6F8462" opacity="0.85" />
      ))}
    </svg>
  );
}

/* ---------- Save heart (wishlist) ---------- */
export function SaveButton({ slug, className = "", label }: { slug: string; className?: string; label?: boolean }) {
  const saved = useStore((s) => s.saved.includes(slug));
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save home"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleLike(slug);
      }}
      className={className}
    >
      <motion.span
        key={String(saved)}
        initial={saved ? { scale: 0.6 } : false}
        animate={{ scale: [0.6, 1.25, 1] }}
        transition={{ duration: 0.35 }}
        className={`inline-flex ${saved ? "text-terracotta" : ""}`}
      >
        <IHeart filled={saved} size={18} />
      </motion.span>
      {label && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}

/* ---------- Countdown to a Hot Deal end ---------- */
function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hrs: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60) };
}

export function useCountdown(endsAt?: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [endsAt]);
  if (!endsAt || now === null) return null;
  return parts(new Date(endsAt).getTime() - now);
}

/* ---------- Count-up number ---------- */
export function CountUp({ from, to, format, duration = 1.4 }: { from: number; to: number; format: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : from);
  useEffect(() => {
    if (!inView || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / (duration * 1000));
      const e = 1 - Math.pow(1 - k, 3);
      setV(from + (to - from) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, from, to, duration]);
  return <span ref={ref} className="tabular">{format(v)}</span>;
}

/* ---------- Drawer: side sheet on laptop, bottom sheet on phone ---------- */
export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const [wide, setWide] = useState(false);
  useEffect(() => setWide(window.matchMedia("(min-width: 768px)").matches), [open]);
  const off = wide ? { x: "100%", y: 0 } : { y: "100%", x: 0 };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("lenis-stopped");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("lenis-stopped");
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-charcoal/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-3xl bg-limewash p-6 shadow-lift md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-3xl md:p-8"
            initial={off}
            animate={{ y: 0, x: 0 }}
            exit={off}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            data-lenis-prevent
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 className="font-serif text-2xl">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 rounded-full p-2 text-cement hover:bg-cement-light hover:text-charcoal">
                <IClose />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-sm font-medium text-charcoal">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-cement">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full h-12 rounded-xl border border-cement-light bg-white px-4 text-[15px] text-charcoal placeholder:text-cement outline-none transition focus:border-terracotta focus:ring-2 focus:ring-terracotta/15";
