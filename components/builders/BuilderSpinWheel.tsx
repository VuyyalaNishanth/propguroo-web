"use client";

import { motion, useReducedMotion } from "framer-motion";
import { BUILDERS } from "@/lib/builders";

/**
 * Builders spin wheel (Bhargav, 16 Dec 2026): concentric rings, each carrying a "train" of buildings seen
 * from the top and curved to follow the ring. Each ring belongs to one builder; rings turn in alternating
 * directions. The centre arrow is a placeholder until Bhargav sends his own design.
 * Drawn in the site palette; these are not the builders' own logos or buildings.
 */

const C = 250; // centre of the 500 × 500 drawing
const PARTNERS = BUILDERS.filter((b) => !b.soon);

const ROOFS = ["#E4E1DB", "#D8C3A5", "#EFE4D4", "#C9C5BE", "#E8DCC8", "#BFB9AF"];

/** point on a circle, angle in degrees with 0 at 12 o'clock */
function pt(r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
}

/** annular sector (a building footprint bent along the ring) */
function sector(r0: number, r1: number, a0: number, a1: number) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = pt(r1, a0);
  const [x1, y1] = pt(r1, a1);
  const [x2, y2] = pt(r0, a1);
  const [x3, y3] = pt(r0, a0);
  return `M${x0} ${y0} A${r1} ${r1} 0 ${large} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${large} 0 ${x3} ${y3} Z`;
}

/** cheap deterministic "random" so server and browser draw the same city */
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

type RingSpec = { r: number; w: number; seed: number; dir: 1 | -1; secs: number };

const RINGS: RingSpec[] = [
  { r: 214, w: 36, seed: 1, dir: 1, secs: 90 },
  { r: 156, w: 32, seed: 7, dir: -1, secs: 70 },
  { r: 104, w: 28, seed: 13, dir: 1, secs: 55 },
];

function Ring({ spec, builder, tone, active, index }: { spec: RingSpec; builder?: string; tone: string; active: boolean; index: number }) {
  const reduce = useReducedMotion();
  const { r, w, seed, dir, secs } = spec;
  const r0 = r - w / 2;
  const r1 = r + w / 2;

  // lay buildings end to end round the ring, like carriages of a train
  const blocks: { a0: number; a1: number; k: number }[] = [];
  // the builder's "engine" block at the front, long enough for its name
  const label = (builder ?? "").toUpperCase();
  const textLen = label.length * (w * 0.34 * 0.68 + 1.2);
  const head = Math.max(26, ((textLen + 14) / r) * (180 / Math.PI));
  let a = head + 2.5;
  let k = 0;
  while (a < 360 - 6) {
    const len = 9 + rnd(seed + k) * 16;
    const a1 = Math.min(a + len, 360 - 2.5);
    blocks.push({ a0: a, a1, k });
    a = a1 + 2.5;
    k++;
  }
  const pathId = `ring-label-${index}`;
  const [lx0, ly0] = pt(r, 3);
  const [lx1, ly1] = pt(r, head - 3);

  return (
    <motion.g
      style={{ transformOrigin: `${C}px ${C}px`, transformBox: "view-box" }}
      initial={reduce ? false : { opacity: 0, rotate: -40 * dir }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: [0, 360 * dir] }}
      transition={
        reduce
          ? undefined
          : { opacity: { duration: 0.8, delay: 0.2 + index * 0.25 }, rotate: { duration: secs, ease: "linear", repeat: Infinity, delay: 0 } }
      }
    >
      {/* rails */}
      <circle cx={C} cy={C} r={r1 + 4} fill="none" stroke="#2B2A28" strokeOpacity={0.18} strokeWidth={1.2} />
      <circle cx={C} cy={C} r={r0 - 4} fill="none" stroke="#2B2A28" strokeOpacity={0.18} strokeWidth={1.2} />
      <circle cx={C} cy={C} r={r} fill="none" stroke="#2B2A28" strokeOpacity={0.08} strokeWidth={w + 10} strokeDasharray="1.5 7" />

      {/* buildings, top view */}
      {blocks.map(({ a0, a1, k }) => {
        const mid = (a0 + a1) / 2;
        const roof = ROOFS[Math.floor(rnd(seed * 3 + k) * ROOFS.length)];
        const kind = Math.floor(rnd(seed * 5 + k) * 4);
        const span = a1 - a0;
        return (
          <g key={k}>
            <path d={sector(r0, r1, a0, a1)} fill={roof} stroke="#2B2A28" strokeOpacity={0.35} strokeWidth={0.8} />
            {/* parapet line */}
            <path d={sector(r0 + 3, r1 - 3, a0 + 0.8, a1 - 0.8)} fill="none" stroke="#2B2A28" strokeOpacity={0.12} strokeWidth={0.8} />
            {/* rooftop details, drawn in the block's own frame */}
            <g transform={`rotate(${mid} ${C} ${C})`}>
              {kind === 0 && (
                <>
                  <rect x={C - 4} y={C - r - 4} width={8} height={8} rx={1} fill="#8E8C87" />
                  <circle cx={C + w * 0.22} cy={C - r + 5} r={2.4} fill="#6F8462" />
                </>
              )}
              {kind === 1 &&
                [-1, 0, 1].map((i) => <rect key={i} x={C - 9 + (i + 1) * 6.5} y={C - r - 6} width={5} height={12} fill="#2B2A28" fillOpacity={0.55} rx={0.5} />)}
              {kind === 2 && (
                <>
                  <circle cx={C} cy={C - r} r={w * 0.22} fill="#6F8462" fillOpacity={0.8} />
                  <circle cx={C} cy={C - r} r={w * 0.1} fill="#E6EBE1" />
                </>
              )}
              {kind === 3 && span > 14 && (
                <>
                  <rect x={C - 7} y={C - r - 3} width={6} height={6} fill="#8E8C87" />
                  <rect x={C + 2} y={C - r - 3} width={6} height={6} fill="#8E8C87" />
                </>
              )}
            </g>
          </g>
        );
      })}

      {/* the builder's lead block, with its name bent along the ring */}
      <path d={sector(r0, r1, 1, head)} fill={active ? "#C2633A" : tone} stroke="#2B2A28" strokeOpacity={0.4} strokeWidth={0.8} style={{ transition: "fill .5s" }} />
      <path id={pathId} d={`M${lx0} ${ly0} A${r} ${r} 0 0 1 ${lx1} ${ly1}`} fill="none" />
      {builder && (
        <text fontSize={w * 0.34} fontWeight={700} letterSpacing={1.2} fill="#F5F2EC" dominantBaseline="central">
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {label}
          </textPath>
        </text>
      )}

      {/* glow on the ring of the builder being shown */}
      <circle cx={C} cy={C} r={r} fill="none" stroke="#C2633A" strokeWidth={w + 14} strokeOpacity={active ? 0.12 : 0} style={{ transition: "stroke-opacity .5s" }} />
    </motion.g>
  );
}

/** Placeholder centre arrow: swap for Bhargav's own design when it arrives. */
function CentreArrow({ active }: { active: number }) {
  const reduce = useReducedMotion();
  // points at the active ring's builder block (each ring keeps turning, so this is a gentle sweep)
  const target = active < 0 ? 0 : active * 120;
  return (
    <g>
      <circle cx={C} cy={C} r={62} fill="#F5F2EC" stroke="#2B2A28" strokeOpacity={0.2} />
      <circle cx={C} cy={C} r={54} fill="none" stroke="#D8C3A5" strokeWidth={2} strokeDasharray="2 5" />
      <motion.g
        style={{ transformOrigin: `${C}px ${C}px`, transformBox: "view-box" }}
        animate={reduce ? { rotate: target } : { rotate: [target - 360, target] }}
        transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
        key={active}
      >
        <path d={`M${C} ${C - 50} L${C + 10} ${C - 4} L${C} ${C + 6} L${C - 10} ${C - 4} Z`} fill="#C2633A" />
        <path d={`M${C} ${C + 6} L${C + 7} ${C + 30} L${C - 7} ${C + 30} Z`} fill="#2B2A28" fillOpacity={0.75} />
      </motion.g>
      <circle cx={C} cy={C} r={7} fill="#2B2A28" />
      <circle cx={C} cy={C} r={2.5} fill="#D8C3A5" />
    </g>
  );
}

/** `active`: index of the builder being shown (0-based), or -1 for none. */
export default function BuilderSpinWheel({ active = -1, className = "" }: { active?: number; className?: string }) {
  return (
    <svg viewBox="0 0 500 500" className={`h-auto w-full ${className}`} role="img" aria-label="Our builders on a turning wheel">
      <circle cx={C} cy={C} r={246} fill="#EFE4D4" fillOpacity={0.6} />
      {RINGS.map((spec, i) => (
        <Ring key={i} index={i} spec={spec} builder={PARTNERS[i]?.name} tone={PARTNERS[i]?.tone ?? "#7A5C43"} active={active === i} />
      ))}
      <CentreArrow active={active} />
    </svg>
  );
}
