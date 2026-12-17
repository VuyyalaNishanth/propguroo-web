"use client";

import { motion, useReducedMotion, type TargetAndTransition } from "framer-motion";

/*
 * Beach vibes for the "Talk to a PropGuroo expert" banner (original illustration):
 * - BeachDoodles: faint doodles across the whole banner, with palm silhouettes drawn like real palms
 * - BeachScene: a sunny day: bright sun with turning rays, white drifting clouds, turquoise sea, lifelike palms,
 *   and the PropGuroo expert seated in a deck chair facing the text, legs stretched out, sipping a coconut,
 *   in a shirt with "PropGuroo" across the chest.
 */

const GOLD = "#A57B45";
const NAVY = "#0E182A";
const LIME = "#F5F2EC";
const SAND = "#D8C3A5";
const TERRA = "#C2633A";
const SAGE = "#6F8462";
const MUD = "#7A5C43";
const SKIN = "#C68A5C";
const SKIN_SHADE = "#a8714a";
const HAIR = "#2B2A28";

type Pt = [number, number];
const f = (n: number) => n.toFixed(1);

/** point on a quadratic bezier, and its unit tangent */
function quad(p0: Pt, p1: Pt, p2: Pt, t: number) {
  const u = 1 - t;
  const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
  const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
  const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  const l = Math.hypot(dx, dy) || 1;
  return { x, y, tx: dx / l, ty: dy / l };
}

/** A palm frond: an arching rib with drooping leaflets on both sides. Returns [rib path, leaflets path]. */
function frond(crown: Pt, angle: number, len: number, droop: number, leaf = 22): [string, string] {
  const a = (angle * Math.PI) / 180;
  const end: Pt = [crown[0] + Math.cos(a) * len, crown[1] + Math.sin(a) * len + droop];
  const ctrl: Pt = [crown[0] + Math.cos(a) * len * 0.55, crown[1] + Math.sin(a) * len * 0.55 - len * 0.28];
  const rib = `M${f(crown[0])} ${f(crown[1])}Q${f(ctrl[0])} ${f(ctrl[1])} ${f(end[0])} ${f(end[1])}`;
  let leaves = "";
  const n = 16;
  for (let i = 2; i <= n; i++) {
    const t = i / n;
    const { x, y, tx, ty } = quad(crown, ctrl, end, t);
    const l = leaf * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 4;
    for (const side of [-1, 1]) {
      // leaflet points back along the rib, out to the side, and sags under gravity
      const nx = -ty * side;
      const ny = tx * side;
      const lx = x + (nx * 0.75 + tx * 0.45) * l;
      const ly = y + (ny * 0.75 + ty * 0.45) * l + l * 0.55;
      const mx = x + (nx * 0.5 + tx * 0.2) * l;
      const my = y + (ny * 0.5 + ty * 0.2) * l + l * 0.1;
      leaves += `M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(lx)} ${f(ly)}`;
    }
  }
  return [rib, leaves];
}

/** A tapered, slightly curved trunk as a filled outline, plus its growth rings. */
function trunk(base: Pt, ctrl: Pt, top: Pt, wBase: number, wTop: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  let rings = "";
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const { x, y, tx, ty } = quad(base, ctrl, top, t);
    const w = (wBase + (wTop - wBase) * t) / 2;
    left.push([x - ty * w, y + tx * w]);
    right.push([x + ty * w, y - tx * w]);
    if (i > 0 && i < n) rings += `M${f(x - ty * w)} ${f(y + tx * w)}Q${f(x + tx * 3)} ${f(y + ty * 3 + 2)} ${f(x + ty * w)} ${f(y - tx * w)}`;
  }
  const outline = `M${left.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}L${right
    .reverse()
    .map((p) => `${f(p[0])} ${f(p[1])}`)
    .join("L")}Z`;
  return { outline, rings };
}

function Palm({ base, ctrl, top, wBase, wTop, size, id, sway = true, delay = 0, silhouette }: { base: Pt; ctrl: Pt; top: Pt; wBase: number; wTop: number; size: number; id: string; sway?: boolean; delay?: number; silhouette?: string }) {
  const reduce = useReducedMotion();
  const t = trunk(base, ctrl, top, wBase, wTop);
  const fronds = [
    { a: 200, l: 1, d: 0.5 },
    { a: 225, l: 0.85, d: 0.25 },
    { a: 255, l: 0.7, d: 0.05 },
    { a: 285, l: 0.72, d: 0.05 },
    { a: 318, l: 0.85, d: 0.25 },
    { a: 345, l: 1, d: 0.5 },
    { a: 170, l: 0.8, d: 0.6 },
    { a: 12, l: 0.8, d: 0.6 },
  ].map((fr) => frond(top, fr.a, size * fr.l, size * fr.d, size * 0.3));
  const leaf = silhouette ?? `url(#${id}-leaf)`;
  return (
    <motion.g
      style={{ originX: 0.5, originY: 1 }}
      animate={sway && !reduce ? { rotate: [-1.6, 1.6, -1.6] } : undefined}
      transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {!silhouette && (
        <defs>
          <linearGradient id={`${id}-trunk`} x1="0" x2="1">
            <stop offset="0" stopColor="#5e4532" />
            <stop offset="0.45" stopColor="#8d6c50" />
            <stop offset="1" stopColor="#4d3828" />
          </linearGradient>
          <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7f9a6e" />
            <stop offset="1" stopColor="#4c6140" />
          </linearGradient>
        </defs>
      )}
      <path d={t.outline} fill={silhouette ?? `url(#${id}-trunk)`} />
      {!silhouette && <path d={t.rings} fill="none" stroke="#4a3526" strokeOpacity="0.55" strokeWidth="1.1" />}
      {fronds.map(([rib, leaves], i) => (
        <motion.g
          key={i}
          animate={sway && !reduce ? { rotate: [0, i % 2 ? 2.5 : -2.5, 0] } : undefined}
          transition={{ duration: 3 + (i % 3), repeat: Infinity, ease: "easeInOut", delay: delay + i * 0.2 }}
          style={{ originX: 0.5, originY: 0.5 }}
        >
          <path d={leaves} fill="none" stroke={leaf} strokeWidth={size * 0.028} strokeLinecap="round" />
          <path d={rib} fill="none" stroke={silhouette ?? "#4c6140"} strokeWidth={size * 0.03} strokeLinecap="round" />
        </motion.g>
      ))}
      {!silhouette && (
        <g>
          <circle cx={top[0] - 4} cy={top[1] + 6} r={size * 0.05} fill="#5e4532" />
          <circle cx={top[0] + 5} cy={top[1] + 7} r={size * 0.05} fill="#6b4f37" />
          <circle cx={top[0]} cy={top[1] + 11} r={size * 0.05} fill="#4d3828" />
        </g>
      )}
    </motion.g>
  );
}

/** A soft, lit-from-below sunset cloud made of overlapping blurred puffs. */
function Cloud({ x, y, s = 1, dur = 40, delay = 0 }: { x: number; y: number; s?: number; dur?: number; delay?: number }) {
  const reduce = useReducedMotion();
  const puffs: [number, number, number, number][] = [
    [0, 10, 26, 14],
    [22, 0, 22, 18],
    [46, 4, 24, 16],
    [68, 12, 20, 11],
    [30, 16, 40, 10],
  ];
  return (
    <motion.g animate={reduce ? undefined : { x: [0, 30, 0] }} transition={{ duration: dur, repeat: Infinity, ease: "easeInOut", delay }}>
      <g transform={`translate(${x} ${y}) scale(${s})`} filter="url(#cloudSoft)">
        {puffs.map(([cx, cy, rx, ry], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#cloudFill)" />
        ))}
        <ellipse cx="36" cy="22" rx="46" ry="6" fill="#c9d9e2" opacity="0.6" />
      </g>
    </motion.g>
  );
}

export function BeachDoodles() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" fill="none" stroke={MUD} strokeLinecap="round" strokeLinejoin="round">
      {/* palm silhouettes, drawn like real palms */}
      <g opacity="0.1" className="max-md:hidden">
        <Palm id="dp1" base={[70, 330]} ctrl={[64, 270]} top={[96, 196]} wBase={10} wTop={6} size={70} silhouette={MUD} delay={0.4} />
        <Palm id="dp2" base={[640, 150]} ctrl={[634, 110]} top={[652, 66]} wBase={6} wTop={4} size={40} silhouette={MUD} delay={1.2} />
      </g>
      <g opacity="0.13" strokeWidth="2">
        {/* birds */}
        <path d="M430 46q8-8 16 0q8-8 16 0M478 70q6-6 12 0q6-6 12 0M520 36q5-5 10 0q5-5 10 0" />
        {/* sun rays doodle */}
        <circle cx="300" cy="44" r="14" />
        <path d="M300 18v-8M300 78v-8M274 44h-8M334 44h-8M282 26l-6-6M318 62l6 6M318 26l6-6M282 62l-6 6" />
        {/* waves */}
        <path d="M150 292q15-10 30 0t30 0 30 0 30 0M430 300q12-8 24 0t24 0 24 0" />
        <path d="M700 296q14-9 28 0t28 0 28 0" />
        {/* shell + starfish */}
        <path d="M360 286c0-14 22-14 22 0zM364 286l3-10M371 286v-11M378 286l-3-10" />
        <path d="M560 270l5 10 11 1-8 7 3 11-11-6-10 6 3-11-8-7 11-1z" />
        {/* sunglasses doodle */}
        <path d="M770 60h18c0 10-4 14-9 14s-9-4-9-14zm24 0h18c0 10-4 14-9 14s-9-4-9-14zm-6 4h6" />
      </g>
    </svg>
  );
}

export function BeachScene() {
  const reduce = useReducedMotion();
  const loop = (a: TargetAndTransition, duration: number, delay = 0) => (reduce ? {} : { animate: a, transition: { duration, delay, repeat: Infinity, ease: "easeInOut" as const } });
  const HORIZON = 188;
  const SUN: Pt = [196, 58];

  return (
    <svg viewBox="0 0 440 290" className="block h-auto w-full" role="img" aria-label="A PropGuroo advisor seated in a beach chair on a sunny beach, sipping a coconut, under palm trees">
      <defs>
        {/* the sea and sand fade into the banner on the left */}
        <linearGradient id="fadeL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="beachFade" maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="290">
          <rect width="440" height="290" fill="url(#fadeL)" />
        </mask>
        <radialGradient id="sunCore" cx="0.42" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#fff7d1" />
          <stop offset="0.5" stopColor="#ffd84d" />
          <stop offset="1" stopColor="#ffb21f" />
        </radialGradient>
        <radialGradient id="sunHalo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe27a" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#ffd25a" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffd25a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5bb7c4" />
          <stop offset="0.5" stopColor="#3f9eaf" />
          <stop offset="1" stopColor="#5fc0c0" />
        </linearGradient>
        <linearGradient id="sandG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0dcbc" />
          <stop offset="1" stopColor="#d9bd94" />
        </linearGradient>
        <linearGradient id="cloudFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.65" stopColor="#f4f8fa" />
          <stop offset="1" stopColor="#d6e4ea" />
        </linearGradient>
        <filter id="cloudSoft" x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* ---------- bright sun with turning rays ---------- */}
      <motion.circle cx={SUN[0]} cy={SUN[1]} r="62" fill="url(#sunHalo)" {...loop({ scale: [1, 1.1, 1] }, 5)} />
      <motion.g style={{ originX: 0.5, originY: 0.5 }} animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }}>
        <circle cx={SUN[0]} cy={SUN[1]} r="46" fill="transparent" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * Math.PI) / 6;
          const r1 = 31;
          const r2 = i % 2 ? 40 : 45;
          return (
            <path
              key={i}
              d={`M${f(SUN[0] + Math.cos(a) * r1)} ${f(SUN[1] + Math.sin(a) * r1)}L${f(SUN[0] + Math.cos(a) * r2)} ${f(SUN[1] + Math.sin(a) * r2)}`}
              stroke="#ffc533"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          );
        })}
      </motion.g>
      <circle cx={SUN[0]} cy={SUN[1]} r="26" fill="#ffe27a" filter="url(#glow)" opacity="0.9" />
      <circle cx={SUN[0]} cy={SUN[1]} r="23" fill="url(#sunCore)" />

      {/* ---------- white clouds drifting ---------- */}
      <Cloud x={70} y={34} s={0.95} dur={44} />
      <Cloud x={262} y={22} s={0.8} dur={36} delay={3} />
      <Cloud x={350} y={70} s={0.62} dur={50} delay={7} />

      {/* gulls */}
      <motion.g {...loop({ x: [0, 36], y: [0, -6] }, 13)} stroke={HAIR} strokeOpacity="0.55" strokeWidth="1.4" fill="none" strokeLinecap="round">
        <path d="M250 104q4-4 8 0q4-4 8 0M272 94q3-3 6 0q3-3 6 0" />
      </motion.g>

      {/* ---------- sea, sand ---------- */}
      <g mask="url(#beachFade)">
        <rect y={HORIZON} width="440" height="52" fill="url(#sea)" />
        <path d={`M0 ${HORIZON}h440`} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.2" />
        {[
          [60, 196, 26],
          [150, 204, 34],
          [250, 198, 22],
          [330, 210, 30],
          [200, 220, 24],
          [380, 197, 18],
        ].map(([x, y, w], i) => (
          <motion.rect key={i} x={x} y={y} width={w} height="2" rx="1" fill="#ffffff" {...loop({ opacity: [0.15, 0.75, 0.15], x: [0, i % 2 ? 5 : -5, 0] }, 2.6 + i * 0.35, i * 0.3)} />
        ))}
        <motion.g {...loop({ x: [0, -20, 0] }, 7)} stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M-10 214q12-5 24 0t24 0 24 0 24 0M140 224q12-5 24 0t24 0 24 0M340 218q10-4 20 0t20 0 20 0" />
        </motion.g>
        <path d="M0 236c70-14 160-16 240-8s150 4 200-6v68H0z" fill="url(#sandG)" />
        <motion.path d="M0 238c70-14 160-16 240-8s150 4 200-6" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.4" fill="none" {...loop({ opacity: [0.3, 0.9, 0.3] }, 4)} />
        <path d="M40 262h6M120 270h4M210 256h5M330 274h6M380 260h4" stroke={MUD} strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* ---------- palms ---------- */}
      <Palm id="pBack" base={[118, 246]} ctrl={[112, 202]} top={[128, 150]} wBase={7} wTop={4.5} size={50} delay={0.8} />
      <Palm id="pFront" base={[426, 286]} ctrl={[434, 184]} top={[414, 100]} wBase={13} wTop={7} size={70} />

      {/* ---------- chair + expert: drawn facing right, mirrored so he faces the text on the left ---------- */}
      <g transform="translate(560 0) scale(-1 1)">
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* rear legs, seat rail, front legs */}
          <path d="M262 226 248 272" stroke="#5e4532" strokeWidth="4" />
          <path d="M240 228 212 272" stroke={MUD} strokeWidth="5" />
          <path d="M240 228 308 220 326 272" stroke={MUD} strokeWidth="5" fill="none" />
          {/* backrest: striped canvas between two rails, leaning back exactly like his back */}
          <g transform="rotate(-14 248 180)">
            <rect x="218" y="110" width="62" height="118" rx="3" fill={LIME} />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={225 + i * 14} y="110" width="7" height="118" fill={TERRA} opacity="0.9" />
            ))}
            <path d="M218 104v128M280 104v128" stroke={MUD} strokeWidth="4.5" />
          </g>
          {/* seat sling under him */}
          <path d="M240 230c22 9 46 4 68-10" stroke="#efe3cf" strokeWidth="8" fill="none" />
          {/* armrest */}
          <path d="M226 194l78 4M302 198v22" stroke={MUD} strokeWidth="5" fill="none" />
        </g>

        <motion.g {...loop({ y: [0, -1, 0] }, 3.5)}>
          {/* legs stretched out over the seat, crossed at the ankle, flip-flops */}
          <path d="M262 222l50-8 30 46" stroke={SKIN_SHADE} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M266 216l54-6 22 40" stroke={SKIN} strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="350" cy="262" rx="12" ry="4" fill={TERRA} />
          <ellipse cx="346" cy="254" rx="12" ry="4" fill="#d47b4f" />
          {/* shorts */}
          <path d="M244 208c10-6 34-8 52-4l2 18c-18 4-40 6-56 4z" fill={SAGE} />
          {/* far arm resting on the armrest, behind the body */}
          <path d="M228 160l-8 32 34 4" stroke={SKIN_SHADE} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* torso: PropGuroo shirt, leaning back into the chair */}
          <g transform="rotate(-14 248 180)">
            <path d="M226 148c4-8 12-12 24-12s20 4 24 12l2 64h-52z" fill="#ffffff" />
            <path d="M243 137l7 11 7-11" fill="none" stroke={SAGE} strokeWidth="2.6" strokeLinejoin="round" />
            {/* un-mirror the name and logo so they read the right way round */}
            <g transform="translate(496 0) scale(-1 1)">
              <text x="248" y="174" textAnchor="middle" className="font-brand" fontSize="8.6" fontWeight="800" fill={NAVY}>
                PropGur<tspan fill={GOLD}>oo</tspan>
              </text>
              <g transform="translate(243 181) scale(0.22)" fill="none">
                <path d="M6 27 32 6l26 21" stroke={NAVY} strokeWidth="6" strokeLinecap="square" />
                <circle cx="40" cy="44" r="12" stroke={GOLD} strokeWidth="6" />
                <circle cx="21" cy="44" r="12" stroke={NAVY} strokeWidth="6" />
              </g>
            </g>
          </g>
          {/* neck + head (resting back, enjoying the sun) */}
          <rect x="236" y="120" width="13" height="16" rx="6" fill={SKIN_SHADE} transform="rotate(-14 242 128)" />
          <motion.g {...loop({ rotate: [0, -3, 0] }, 5, 1)} style={{ originX: 0.5, originY: 1 }}>
            <circle cx="222" cy="104" r="4.5" fill={SKIN_SHADE} />
            <ellipse cx="240" cy="100" rx="20" ry="23" fill={SKIN} />
            <path d="M219 98c-4-20 9-31 24-30 15 1 23 11 19 30-3-10-10-15-20-14-10 1-18 5-23 14z" fill={HAIR} />
            <path d="M224 96h13c0 7-3 10-6.5 10S224 103 224 96zm20 0h13c0 7-3 10-6.5 10S244 103 244 96z" fill={HAIR} />
            <path d="M237 98h7" stroke={HAIR} strokeWidth="2" />
            <motion.path d="M227 98l3.5 3.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" {...loop({ opacity: [0, 0, 1, 0] }, 3.5)} />
            <path d="M236 113q6 4 12 0" stroke="#6b3424" strokeWidth="2" fill="none" strokeLinecap="round" />
          </motion.g>
          {/* near arm: coconut up at the mouth with a straw */}
          <path d="M272 158l16 28 2-26" stroke={SKIN} strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M270 154l6 14" stroke="#ffffff" strokeWidth="13" strokeLinecap="round" />
          <motion.g {...loop({ y: [0, -4, -4, 0], rotate: [0, -4, -4, 0] }, 4, 0.5)}>
            <path d="M282 142 250 112" stroke={TERRA} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M292 136l6-14" stroke={MUD} strokeWidth="1.4" />
            <path d="M290 124l15-4-6-7z" fill="#e3c36a" />
            <circle cx="287" cy="152" r="13" fill="#6b4a2e" />
            <ellipse cx="287" cy="141" rx="10" ry="3.6" fill="#f0e6cf" />
            <path d="M279 147q6 4 13-1" stroke="#8a6a4a" strokeWidth="1.4" fill="none" />
            <circle cx="285" cy="158" r="6.5" fill={SKIN} />
          </motion.g>
          {!reduce &&
            [0, 1, 2].map((i) => (
              <motion.circle key={i} cx={296 + i * 5} cy="126" r={2 - i * 0.4} fill="#ffffff" initial={{ opacity: 0 }} animate={{ y: [0, -24], opacity: [0, 0.9, 0] }} transition={{ duration: 2.4, delay: i * 0.7, repeat: Infinity }} />
            ))}
        </motion.g>
      </g>
    </svg>
  );
}
