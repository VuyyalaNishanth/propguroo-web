"use client";

import { motion, useReducedMotion } from "framer-motion";

const NAVY = "#0E182A";
const GOLD = "#A57B45";

/**
 * PropGuroo "roof & eyes" mark, redrawn as a vector from the logo animation video.
 * The pupils scan left → right → centre, as in the original animation.
 * Replace with the official SVG once the vector original arrives (handover pack open item).
 */
export function LogoMark({
  size = 40,
  tone = "dark",
  scan = true,
  className,
}: {
  size?: number;
  tone?: "dark" | "light";
  scan?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const roof = tone === "light" ? "#F5F2EC" : NAVY;
  const leftRing = tone === "light" ? "#F5F2EC" : NAVY;
  const animate = scan && !reduce;

  const pupil = {
    animate: animate ? { x: [0, -3.2, -3.2, 3.2, 3.2, 0, 0], y: [0, 0, -1.5, -1.5, 0, 0, 0] } : undefined,
    transition: animate
      ? { duration: 4.2, times: [0, 0.12, 0.3, 0.45, 0.62, 0.75, 1], repeat: Infinity, repeatDelay: 2.4, ease: "easeInOut" as const }
      : undefined,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden className={className}>
      {/* roof */}
      <path d="M6 27 32 6l26 21" stroke={roof} strokeWidth="5.5" strokeLinecap="square" />
      {/* gold ring (behind) */}
      <circle cx="40" cy="44" r="12" stroke={GOLD} strokeWidth="5" />
      {/* navy ring, over the gold on its right edge */}
      <circle cx="21" cy="44" r="12" stroke={leftRing} strokeWidth="5" />
      {/* gold ring re-drawn over the navy at the lower crossing, so the rings interlock */}
      <path d="M33.1 53.8A12 12 0 0 1 28.7 48.1" stroke={GOLD} strokeWidth="5" />
      {/* pupils */}
      <motion.g {...pupil}>
        <circle cx="19.5" cy="44" r="4" fill={GOLD} />
        <circle cx="38.5" cy="44" r="4" fill={GOLD} />
      </motion.g>
    </svg>
  );
}

export function Logo({
  tone = "dark",
  size = "md",
  scan = true,
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  scan?: boolean;
}) {
  const s = { sm: { mark: 32, word: "text-[19px]" }, md: { mark: 40, word: "text-[24px]" }, lg: { mark: 72, word: "text-[44px]" } }[size];
  const word = tone === "light" ? "text-limewash" : "text-navy";
  return (
    <span className="inline-flex items-center gap-2.5 select-none" aria-label="PropGuroo">
      <LogoMark size={s.mark} tone={tone} scan={scan} />
      <span className={`font-brand font-semibold leading-none tracking-[-0.02em] ${s.word} ${word}`}>
        PropGur<span className="text-gold">oo</span>
      </span>
    </span>
  );
}
