"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Right side of the /builders header: three stylised towers with the builder name on each.
 *  Drawn in the site palette; these are not the builders' own logos or buildings. */

const GROUND = 430;

function Windows({ x, y, cols, rows, w, h, gx, gy, lit, off, seed }: { x: number; y: number; cols: number; rows: number; w: number; h: number; gx: number; gy: number; lit: string; off: string; seed: number }) {
  const reduce = useReducedMotion();
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const on = (i * 7 + seed) % 5 === 0;
      const twinkle = !reduce && (i * 11 + seed) % 9 === 0;
      cells.push(
        <motion.rect
          key={i}
          x={x + c * (w + gx)}
          y={y + r * (h + gy)}
          width={w}
          height={h}
          rx={1.5}
          fill={on ? lit : off}
          animate={twinkle ? { fill: [off, lit, lit, off] } : undefined}
          transition={twinkle ? { duration: 5, times: [0, 0.2, 0.7, 1], repeat: Infinity, delay: (i % 7) * 0.9 + seed * 0.3 } : undefined}
        />,
      );
    }
  return <g>{cells}</g>;
}

function Rise({ delay, children }: { delay: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.g initial={reduce ? false : { y: 420 }} animate={{ y: 0 }} transition={{ delay, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.g>
  );
}

function Sign({ x, y, w, text, bg, fg, size = 15 }: { x: number; y: number; w: number; text: string; bg: string; fg: string; size?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={26} rx={4} fill={bg} />
      <text x={x + w / 2} y={y + 17.5} textAnchor="middle" fill={fg} fontSize={size} fontWeight={700} letterSpacing="0.14em" style={{ fontFamily: "var(--font-brand), sans-serif" }}>
        {text}
      </text>
    </g>
  );
}

export default function BuilderSkyline() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 520 460" className="h-auto w-full" role="img" aria-label="Brigade, Sattva and Brik & Boly towers">
      <defs>
        <clipPath id="sky-ground">
          <rect x="0" y="0" width="520" height={GROUND} />
        </clipPath>
        <linearGradient id="sky-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#3a3936" />
          <stop offset="0.55" stopColor="#2B2A28" />
          <stop offset="1" stopColor="#1f1e1c" />
        </linearGradient>
        <radialGradient id="sky-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#C2633A" stopOpacity="0.35" />
          <stop offset="1" stopColor="#C2633A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sun glow + backdrop circle */}
      <circle cx="290" cy="230" r="200" fill="#efe4d4" />
      <motion.circle cx="410" cy="120" r="90" fill="url(#sky-sun)" animate={reduce ? undefined : { scale: [1, 1.08, 1] }} transition={{ duration: 6, repeat: Infinity }} />
      <circle cx="410" cy="120" r="30" fill="#D8C3A5" />

      {/* clouds */}
      {[
        { x: 60, y: 90, s: 1, d: 0 },
        { x: 330, y: 60, s: 0.8, d: 3 },
      ].map((c, i) => (
        <motion.g key={i} animate={reduce ? undefined : { x: [0, 26, 0] }} transition={{ duration: 14 + i * 4, repeat: Infinity, ease: "easeInOut", delay: c.d }}>
          <g transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill="#F5F2EC">
            <ellipse cx="30" cy="16" rx="30" ry="12" />
            <ellipse cx="56" cy="10" rx="22" ry="12" />
            <ellipse cx="78" cy="18" rx="22" ry="9" />
          </g>
        </motion.g>
      ))}

      <g clipPath="url(#sky-ground)">
        {/* Brik & Boly: brick low-rise, left */}
        <Rise delay={0.35}>
          <rect x="34" y="246" width="140" height="190" fill="#7A5C43" />
          <rect x="34" y="246" width="140" height="10" fill="#5f4633" />
          {Array.from({ length: 17 }).map((_, r) => (
            <path key={r} d={`M34 ${266 + r * 10}h140`} stroke="#8d6c51" strokeWidth="1" />
          ))}
          <Windows x={48} y={282} cols={4} rows={6} w={20} h={14} gx={11} gy={11} lit="#F2C98A" off="#5a4230" seed={2} />
          {/* arched entrance */}
          <path d="M90 430v-26a14 14 0 0 1 28 0v26z" fill="#3f2e21" />
          <Sign x={44} y={212} w={120} text="BRIK & BOLY" bg="#F5F2EC" fg="#7A5C43" size={12.5} />
          <path d="M60 238v8M148 238v8" stroke="#F5F2EC" strokeWidth="2" />
        </Rise>

        {/* Brigade: tall glass tower, centre */}
        <Rise delay={0.15}>
          <path d="M196 96h128v340H196z" fill="url(#sky-glass)" />
          <path d="M196 96 260 58l64 38z" fill="#1f1e1c" />
          <path d="M260 22v36" stroke="#2B2A28" strokeWidth="3" />
          <motion.circle cx="260" cy="20" r="4" fill="#C2633A" animate={reduce ? undefined : { opacity: [1, 0.2, 1] }} transition={{ duration: 1.6, repeat: Infinity }} />
          {/* glass reflection band */}
          <path d="M206 96h18v340h-18z" fill="#F5F2EC" opacity="0.06" />
          <Windows x={208} y={150} cols={5} rows={13} w={16} h={12} gx={7.5} gy={9} lit="#F2C98A" off="#3c3b38" seed={5} />
          <Sign x={204} y={108} w={112} text="BRIGADE" bg="#C2633A" fg="#F5F2EC" />
          <path d="M240 436v-24h40v24" fill="#1f1e1c" />
        </Rise>

        {/* Sattva: sage mid-rise with balconies, right */}
        <Rise delay={0.55}>
          <rect x="344" y="176" width="138" height="260" fill="#6F8462" />
          <rect x="344" y="176" width="138" height="12" fill="#5c6f51" />
          {Array.from({ length: 9 }).map((_, r) => (
            <g key={r}>
              <rect x="354" y={214 + r * 24} width="118" height="14" rx="1.5" fill={r % 3 === 1 ? "#F2C98A" : "#4f6045"} />
              <rect x="350" y={226 + r * 24} width="126" height="4" fill="#F5F2EC" opacity="0.85" />
            </g>
          ))}
          <Sign x={360} y={144} w={106} text="SATTVA" bg="#F5F2EC" fg="#6F8462" />
          <path d="M374 170v6M452 170v6" stroke="#F5F2EC" strokeWidth="2" />
        </Rise>
      </g>

      {/* ground, trees */}
      <path d={`M0 ${GROUND}h520`} stroke="#2B2A28" strokeOpacity="0.25" strokeWidth="2" />
      <rect x="0" y={GROUND + 1} width="520" height="29" fill="#D8C3A5" opacity="0.5" />
      {[
        { x: 18, s: 1 },
        { x: 184, s: 0.8 },
        { x: 334, s: 0.85 },
        { x: 500, s: 1.1 },
      ].map((t, i) => (
        <motion.g key={i} style={{ originX: 0.5, originY: 1 }} animate={reduce ? undefined : { rotate: [-2, 2, -2] }} transition={{ duration: 4 + i, repeat: Infinity, ease: "easeInOut" }}>
          <g transform={`translate(${t.x} ${GROUND}) scale(${t.s})`}>
            <path d="M0 0v-22" stroke="#7A5C43" strokeWidth="3" />
            <circle cx="0" cy="-32" r="14" fill="#6F8462" />
            <circle cx="-7" cy="-24" r="9" fill="#5c6f51" />
          </g>
        </motion.g>
      ))}
    </svg>
  );
}
