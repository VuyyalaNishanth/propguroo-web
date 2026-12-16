"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Living room seen from behind the sofa: one person watches a 3D walkthrough on the TV
 * (door swings open, a walker moves down the hall, the compass turns), the other holds up a tablet
 * with a 3D model of the home turning above it. Drawn in the site's palette.
 */

const CHAR = "#2B2A28";
const SAND = "#D8C3A5";
const MUD = "#7A5C43";
const TERRA = "#C2633A";
const SAGE = "#6F8462";
const GOLD = "#A57B45";
const LIME = "#F5F2EC";
const SKIN = "#c68b62";

export default function WalkScene({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const loop = (duration: number, extra: object = {}) => (reduce ? { duration: 0 } : { duration, repeat: Infinity, ease: "easeInOut" as const, ...extra });

  return (
    <svg viewBox="0 0 640 460" className={className} role="img" aria-label="Two people on a sofa exploring a home in 3D on the TV and on a tablet">
      <defs>
        <radialGradient id="ws-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe3b0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe3b0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ws-tvglow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3c98b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f3c98b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ws-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f3c98b" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f3c98b" stopOpacity="0" />
        </linearGradient>
        <clipPath id="ws-screen">
          <rect x="180" y="78" width="310" height="174" rx="4" />
        </clipPath>
      </defs>

      {/* room */}
      <rect y="412" width="640" height="48" fill="#cdb594" />
      <path d="M0 424h640M0 440h640" stroke="#bfa582" strokeWidth="1" />

      {/* wall art */}
      <rect x="44" y="86" width="86" height="104" rx="3" fill={LIME} stroke={MUD} strokeWidth="4" />
      <circle cx="74" cy="124" r="16" fill={TERRA} opacity="0.85" />
      <path d="M52 182c18-26 34-34 70-30v30z" fill={SAGE} opacity="0.85" />

      {/* pendant */}
      <path d="M560 0v58" stroke={CHAR} strokeWidth="2" />
      <path d="M538 84c0-16 10-26 22-26s22 10 22 26z" fill={CHAR} />
      <motion.circle cx="560" cy="92" r="46" fill="url(#ws-glow)" animate={reduce ? undefined : { opacity: [0.7, 1, 0.7] }} transition={loop(4)} />

      {/* soft glow of the TV on the wall */}
      <ellipse cx="335" cy="165" rx="230" ry="150" fill="url(#ws-tvglow)" />

      {/* TV console */}
      <rect x="196" y="290" width="278" height="44" rx="4" fill={MUD} />
      <path d="M196 312h278" stroke="#6a4f39" strokeWidth="1.5" />
      <path d="M226 290v-14h18v14z" fill={SAND} />
      <path d="M235 276c-8-14-4-26 0-32 4 6 8 18 0 32z" fill={SAGE} />

      {/* TV */}
      <rect x="170" y="68" width="330" height="194" rx="10" fill={CHAR} />
      <g clipPath="url(#ws-screen)">
        {/* the walkthrough on screen: a hallway in one-point perspective */}
        <polygon points="180,78 490,78 380,128 290,128" fill="#e9dcc6" />
        <polygon points="180,252 490,252 380,202 290,202" fill="#c9a27a" />
        {[-120, -60, 0, 60, 120].map((d) => (
          <path key={d} d={`M${335 + d * 1.3} 252L${335 + d * 0.38} 202`} stroke="#b48d66" strokeWidth="1" />
        ))}
        <polygon points="180,78 290,128 290,202 180,252" fill="#f4ecde" />
        <polygon points="490,78 380,128 380,202 490,252" fill="#e6d6bd" />
        <polygon points="410,136 452,118 452,158 410,170" fill={SAGE} opacity="0.7" />
        <rect x="290" y="128" width="90" height="74" fill="#f8f2e7" />
        {/* doorway with light beyond, door swinging open */}
        <rect x="318" y="146" width="34" height="56" fill="#fff4d6" />
        <motion.rect
          x="318"
          y="146"
          width="34"
          height="56"
          fill={MUD}
          style={{ originX: 0 }}
          animate={reduce ? { scaleX: 0.3 } : { scaleX: [1, 1, 0.22, 0.22, 1] }}
          transition={loop(6, { times: [0, 0.15, 0.4, 0.85, 1] })}
        />
        {/* path and walker */}
        <path d="M335 250V206" stroke={LIME} strokeWidth="2" strokeDasharray="4 5" opacity="0.9" />
        <motion.circle cx="335" r="5" fill={TERRA} stroke={LIME} strokeWidth="2" animate={reduce ? { cy: 220 } : { cy: [246, 246, 208, 208] }} transition={loop(6, { times: [0, 0.3, 0.8, 1] })} />
        {/* on-screen controls */}
        <rect x="190" y="222" width="24" height="22" rx="6" fill={CHAR} opacity="0.75" />
        <path d="M202 228l-6 9h12z" fill={LIME} />
        <circle cx="468" cy="102" r="15" fill={LIME} opacity="0.92" />
        <motion.g animate={reduce ? undefined : { rotate: [0, 0, 90, 90, 0] }} transition={loop(8, { times: [0, 0.2, 0.45, 0.85, 1] })}>
          <circle cx="468" cy="102" r="15" fill="transparent" />
          <path d="M468 91l3 11h-6z" fill={TERRA} />
          <path d="M468 113l3-11h-6z" fill={CHAR} />
        </motion.g>
        <text x="468" y="128" textAnchor="middle" fontSize="8" fontWeight="700" fill={LIME} style={{ fontFamily: "var(--font-brand), sans-serif" }}>
          3D
        </text>
      </g>
      <rect x="170" y="68" width="330" height="194" rx="10" fill="none" stroke="#1d1c1a" strokeWidth="3" />

      {/* floor lamp */}
      <path d="M612 196v220" stroke={CHAR} strokeWidth="3" />
      <path d="M596 416h32" stroke={CHAR} strokeWidth="4" strokeLinecap="round" />
      <path d="M592 196h40l-7-34h-26z" fill={LIME} stroke={SAND} strokeWidth="2" />
      <circle cx="612" cy="200" r="40" fill="url(#ws-glow)" opacity="0.7" />

      {/* plant */}
      <path d="M14 416l6-40h36l6 40z" fill={TERRA} />
      <path d="M38 378c-24-20-30-56-16-80 8 26 18 46 16 80zm0 0c18-24 44-34 62-26-22 6-40 16-62 26zm0 0c-2-34 10-62 30-74-4 26-16 52-30 74z" fill={SAGE} />

      {/* person on the left: watching the TV, arm along the sofa back */}
      <motion.g animate={reduce ? undefined : { y: [0, -1.5, 0] }} transition={loop(4)}>
        <path d="M186 352c0-34 20-48 50-48s50 14 50 48z" fill={TERRA} />
        <path d="M200 316c-30 4-64 10-92 16" stroke={TERRA} strokeWidth="17" strokeLinecap="round" fill="none" />
        <circle cx="106" cy="333" r="9" fill={SKIN} />
        <path d="M222 304h28v-10h-28z" fill={SKIN} />
        <circle cx="236" cy="276" r="26" fill={CHAR} />
        <path d="M212 270c4-18 16-26 26-26 14 0 24 10 25 24-14-8-34-8-51 2z" fill="#3a3936" />
        <ellipse cx="210" cy="280" rx="4" ry="7" fill={SKIN} />
        <ellipse cx="262" cy="280" rx="4" ry="7" fill={SKIN} />
      </motion.g>

      {/* person on the right: holding a tablet up, the home turning above it in 3D */}
      <g transform="translate(34 0)">
      <motion.g animate={reduce ? undefined : { y: [0, -1.5, 0] }} transition={loop(4.6, { delay: 0.6 })}>
        <path d="M374 352c0-32 18-46 46-46s46 14 46 46z" fill="#2c3e5c" />
        <path d="M456 318c14-12 26-28 38-46" stroke="#2c3e5c" strokeWidth="15" strokeLinecap="round" fill="none" />
        <path d="M408 306h24v-10h-24z" fill={SKIN} />
        <circle cx="420" cy="282" r="24" fill="#5a3a28" />
        <circle cx="420" cy="252" r="11" fill="#5a3a28" />
        <path d="M410 252h20" stroke={GOLD} strokeWidth="3" />
        <ellipse cx="396" cy="286" rx="4" ry="6.5" fill={SKIN} />
        <ellipse cx="444" cy="286" rx="4" ry="6.5" fill={SKIN} />
        <g transform="rotate(-10 508 254)">
          <rect x="478" y="234" width="60" height="40" rx="6" fill="#3a3936" stroke="#1d1c1a" strokeWidth="2" />
          <circle cx="487" cy="243" r="2.5" fill="#1d1c1a" />
        </g>
        <circle cx="496" cy="268" r="8" fill={SKIN} />
        {/* light rising from the tablet */}
        <polygon points="486,236 532,228 562,196 456,204" fill="url(#ws-beam)" />
        {/* the 3D home, turning */}
        <motion.g animate={reduce ? undefined : { y: [0, -4, 0] }} transition={loop(3.2)}>
          <ellipse cx="508" cy="206" rx="44" ry="8" fill={GOLD} opacity="0.25" />
          <g transform="translate(508 168) scale(1.4) translate(-508 -168)">
          <motion.g animate={reduce ? undefined : { scaleX: [1, -1, 1] }} transition={loop(9)}>
            <circle cx="508" cy="168" r="40" fill="transparent" />
            <path d="M480 194v-30h30v30z" fill="#fff8ec" fillOpacity="0.85" stroke={GOLD} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M510 194l22-10v-28l-22 8z" fill="#f3c98b" fillOpacity="0.55" stroke={GOLD} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M477 165l18-22 18 21M495 143l22-10 18 23-22 8" stroke={TERRA} strokeWidth="2.4" fill="#C2633A" fillOpacity="0.25" strokeLinejoin="round" />
            <path d="M490 194v-14h9v14z" fill={TERRA} fillOpacity="0.7" />
            <path d="M517 172l9-4v8l-9 4z" fill={GOLD} />
          </motion.g>
          </g>
        </motion.g>
        <motion.path
          d="M560 132l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"
          fill="#f3c98b"
          animate={reduce ? undefined : { opacity: [0, 1, 0], scale: [0.6, 1, 0.6] }}
          transition={loop(2.4)}
        />
      </motion.g>
      </g>

      {/* sofa, seen from behind */}
      <path d="M48 436V352c0-16 12-26 28-26h488c16 0 28 10 28 26v84z" fill={SAGE} />
      <path d="M60 336c6-6 12-8 20-8h480c8 0 14 2 20 8" stroke="#86997a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M232 340v96M412 340v96" stroke="#5f7454" strokeWidth="2" />
      <rect x="30" y="346" width="36" height="92" rx="14" fill="#62775a" />
      <rect x="574" y="346" width="36" height="92" rx="14" fill="#62775a" />
      <path d="M70 438v12M570 438v12" stroke={CHAR} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
