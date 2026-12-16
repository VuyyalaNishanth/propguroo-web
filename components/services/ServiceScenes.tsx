"use client";

import { motion, useReducedMotion, type TargetAndTransition } from "framer-motion";

/** One small animated scene per service, drawn in the site palette. viewBox 360 × 200. */

const C = { char: "#2B2A28", lime: "#F5F2EC", sand: "#D8C3A5", soft: "#efe4d4", mud: "#7A5C43", terra: "#C2633A", sage: "#6F8462", navy: "#0E182A", gold: "#A57B45", white: "#ffffff" };

function useLoop() {
  const reduce = useReducedMotion();
  return (a: TargetAndTransition, duration = 3, delay = 0) =>
    reduce ? {} : { animate: a, transition: { duration, delay, repeat: Infinity, ease: "easeInOut" as const } };
}

const Ground = () => (
  <>
    <ellipse cx="180" cy="186" rx="150" ry="10" fill={C.sand} opacity="0.55" />
  </>
);

function House({ x = 0, y = 0, body = C.lime, roof = C.terra, s = 1 }: { x?: number; y?: number; body?: string; roof?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-50" y="-70" width="100" height="70" fill={body} stroke={C.char} strokeWidth="3" />
      <path d="M-62 -66 0-112l62 46" fill="none" stroke={roof} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="-12" y="-36" width="24" height="36" rx="2" fill={C.mud} />
      <rect x="-40" y="-56" width="20" height="18" rx="2" fill={C.sand} stroke={C.char} strokeWidth="2" />
      <rect x="20" y="-56" width="20" height="18" rx="2" fill={C.sand} stroke={C.char} strokeWidth="2" />
    </g>
  );
}

function NewPurchase() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      <House x={150} y={182} />
      {/* key on a ring, swinging */}
      <motion.g {...loop({ rotate: [-12, 12, -12] }, 2.6)}>
        <circle cx="262" cy="52" r="110" fill="transparent" />
        <path d="M262 52v34" stroke={C.char} strokeWidth="2" />
        <circle cx="262" cy="98" r="14" fill="none" stroke={C.gold} strokeWidth="6" />
        <path d="M262 112v46m0-14h12m-12 10h9" stroke={C.gold} strokeWidth="6" strokeLinecap="round" />
        <rect x="236" y="118" width="20" height="30" rx="4" fill={C.terra} transform="rotate(-10 246 133)" />
      </motion.g>
      <circle cx="262" cy="50" r="4" fill={C.char} />
      {[
        [96, 50, C.terra],
        [210, 36, C.sage],
        [60, 96, C.gold],
        [232, 84, C.terra],
      ].map(([x, y, c], i) => (
        <motion.circle key={i} cx={x as number} cy={y as number} r="4" fill={c as string} {...loop({ scale: [0, 1.2, 0], opacity: [0, 1, 0] }, 2.2, i * 0.5)} />
      ))}
    </g>
  );
}

function Resale() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      <House x={170} y={182} body={C.white} roof={C.mud} />
      {/* swap arrows turning around the house */}
      <motion.g {...loop({ rotate: [0, 360] }, 10)}>
        <circle cx="170" cy="120" r="92" fill="transparent" />
        <path d="M90 120a80 80 0 0 1 80-80" fill="none" stroke={C.sage} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" />
        <path d="m164 32 10 8-10 8" fill="none" stroke={C.sage} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M250 120a80 80 0 0 1-80 80" fill="none" stroke={C.terra} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" />
      </motion.g>
      {/* verified seal */}
      <motion.g {...loop({ scale: [1, 1.12, 1] }, 2.4)}>
        <circle cx="246" cy="78" r="24" fill={C.sage} />
        <path d="m235 78 8 8 14-16" fill="none" stroke={C.lime} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      <text x="246" y="120" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="0.12em" fill={C.sage}>TITLE OK</text>
    </g>
  );
}

function Plot() {
  const loop = useLoop();
  const tile = (x: number, y: number, fill: string, k: number) => <path key={k} d={`M${x} ${y}l40-20 40 20-40 20z`} fill={fill} stroke={C.lime} strokeWidth="2" />;
  const tiles = [];
  let k = 0;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const x = 100 + (c - r) * 40;
      const y = 80 + (c + r) * 20;
      tiles.push(tile(x, y, r === 1 && c === 2 ? C.terra : (r + c) % 2 ? "#a9b89c" : "#93a585", k++));
    }
  return (
    <g transform="translate(40 -6)">
      <ellipse cx="140" cy="186" rx="150" ry="10" fill={C.sand} opacity="0.55" />
      {tiles}
      {/* boundary dashes on the picked plot */}
      <motion.path d="M140 120l40-20 40 20-40 20z" fill="none" stroke={C.char} strokeWidth="2.5" strokeDasharray="6 5" {...loop({ strokeDashoffset: [0, -22] }, 1.2)} />
      {/* boundary pegs with flags */}
      {[
        [140, 120],
        [180, 100],
        [220, 120],
        [180, 140],
      ].map(([x, y], i) => (
        <motion.g key={i} {...loop({ y: [0, -4, 0] }, 1.8, i * 0.3)}>
          <path d={`M${x} ${y}v-26`} stroke={C.char} strokeWidth="2.5" />
          <path d={`M${x} ${y - 26}l14 5-14 5z`} fill={C.gold} />
        </motion.g>
      ))}
      <rect x="230" y="30" width="78" height="26" rx="13" fill={C.char} />
      <text x="269" y="47" textAnchor="middle" fontSize="11" fontWeight="700" fill={C.lime} letterSpacing="0.08em">
        APPROVED
      </text>
    </g>
  );
}

function Sell() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      <House x={130} y={182} body={C.lime} roof={C.sage} />
      {/* sign post */}
      <path d="M250 184V60m0 8h-40" stroke={C.mud} strokeWidth="6" strokeLinecap="round" />
      <motion.g {...loop({ rotate: [-6, 6, -6] }, 2.4)}>
        <circle cx="220" cy="68" r="60" fill="transparent" />
        <path d="M206 68v14m28-14v14" stroke={C.char} strokeWidth="2" />
        <rect x="188" y="82" width="64" height="38" rx="4" fill={C.terra} />
        <text x="220" y="106" textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="0.12em" fill={C.lime}>
          SOLD
        </text>
      </motion.g>
      <motion.g {...loop({ y: [0, -8, 0], rotate: [0, -4, 0] }, 3)}>
        <path d="M44 70h44l14 14-14 14H44z" fill={C.gold} />
        <circle cx="54" cy="84" r="4" fill={C.lime} />
        <text x="76" y="89" textAnchor="middle" fontSize="13" fontWeight="800" fill={C.lime}>₹</text>
      </motion.g>
    </g>
  );
}

function Loan() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      {/* bank */}
      <path d="M70 82 140 46l70 36z" fill={C.navy} />
      <rect x="76" y="82" width="128" height="10" fill={C.navy} />
      {[90, 118, 146, 174].map((x) => (
        <rect key={x} x={x} y="96" width="14" height="70" fill={C.lime} stroke={C.char} strokeWidth="2" />
      ))}
      <rect x="70" y="166" width="140" height="14" fill={C.navy} />
      <circle cx="140" cy="68" r="7" fill={C.gold} />
      {/* coins dropping onto a stack */}
      {[0, 1, 2].map((i) => (
        <motion.g key={i} {...loop({ y: [-90, 0, 0, 0], opacity: [0, 1, 1, 0] }, 3, i * 0.45)}>
          <ellipse cx="270" cy={172 - i * 14} rx="24" ry="8" fill={C.gold} stroke={C.mud} strokeWidth="2" />
        </motion.g>
      ))}
      <ellipse cx="270" cy="186" rx="26" ry="8" fill={C.mud} opacity="0.4" />
      <motion.g {...loop({ y: [0, -6, 0] }, 2.6)}>
        <rect x="236" y="40" width="68" height="34" rx="17" fill={C.sage} />
        <text x="270" y="62" textAnchor="middle" fontSize="13" fontWeight="800" fill={C.lime}>
          BEST %
        </text>
      </motion.g>
    </g>
  );
}

function Legal() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      <rect x="96" y="30" width="130" height="152" rx="8" fill={C.white} stroke={C.char} strokeWidth="3" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="114" y={54 + i * 16} width={i % 3 === 2 ? 60 : 94} height="6" rx="3" fill={C.sand} />
      ))}
      <path d="M114 158h40" stroke={C.char} strokeWidth="2" />
      {/* magnifier sweeping the lines */}
      <motion.g {...loop({ x: [0, 50, 10, 0], y: [0, 30, 60, 0] }, 5)}>
        <circle cx="140" cy="70" r="20" fill={C.lime} fillOpacity="0.5" stroke={C.char} strokeWidth="4" />
        <path d="m154 84 18 18" stroke={C.char} strokeWidth="7" strokeLinecap="round" />
      </motion.g>
      {/* stamp */}
      <motion.g {...loop({ scale: [1.4, 1, 1, 1.4], opacity: [0, 1, 1, 0] }, 3)}>
        <rect x="222" y="124" width="80" height="32" rx="4" fill="none" stroke={C.sage} strokeWidth="4" transform="rotate(-10 262 140)" />
        <text x="262" y="146" textAnchor="middle" fontSize="16" fontWeight="800" letterSpacing="0.14em" fill={C.sage} transform="rotate(-10 262 140)">
          CLEAR
        </text>
      </motion.g>
    </g>
  );
}

function Interiors() {
  const loop = useLoop();
  return (
    <g>
      <Ground />
      {/* frame */}
      <rect x="132" y="34" width="70" height="50" rx="3" fill={C.sand} stroke={C.mud} strokeWidth="4" />
      <path d="m138 78 18-20 14 14 10-8 16 14" fill="none" stroke={C.sage} strokeWidth="3" />
      {/* sofa */}
      <rect x="96" y="118" width="150" height="40" rx="14" fill={C.terra} />
      <rect x="84" y="130" width="24" height="40" rx="10" fill="#a9532f" />
      <rect x="234" y="130" width="24" height="40" rx="10" fill="#a9532f" />
      <rect x="110" y="146" width="122" height="22" rx="8" fill="#d0764f" />
      <path d="M104 170v12m134-12v12" stroke={C.mud} strokeWidth="5" strokeLinecap="round" />
      {/* lamp with glow */}
      <motion.circle cx="290" cy="70" r="34" fill={C.gold} {...loop({ opacity: [0.1, 0.35, 0.1] }, 3)} />
      <path d="M290 76v106m-14 0h28" stroke={C.char} strokeWidth="4" strokeLinecap="round" />
      <path d="M272 76h36l-8-26h-20z" fill={C.gold} />
      {/* plant */}
      <motion.g {...loop({ rotate: [-3, 3, -3] }, 3.4)}>
        <circle cx="56" cy="180" r="80" fill="transparent" />
        <path d="M56 150c-16-10-20-30-14-44 10 10 14 26 14 44zm0 0c10-14 26-20 38-16-6 12-20 18-38 16zm0 0c-2-20 6-40 18-48 4 16-4 36-18 48z" fill={C.sage} />
      </motion.g>
      <path d="M42 150h28l-4 32H46z" fill={C.mud} />
      {/* swatches */}
      {[C.terra, C.sage, C.sand].map((c, i) => (
        <motion.rect key={c} x={36 + i * 22} y="40" width="18" height="30" rx="3" fill={c} {...loop({ y: [0, -5, 0] }, 2.2, i * 0.3)} />
      ))}
    </g>
  );
}

const SCENES: Record<string, () => React.ReactElement> = {
  "new-purchase": NewPurchase,
  resale: Resale,
  "plot-purchase": Plot,
  sell: Sell,
  "home-loan": Loan,
  "legal-check": Legal,
  interiors: Interiors,
};

export default function ServiceScene({ slug, className }: { slug: string; className?: string }) {
  const Scene = SCENES[slug] ?? NewPurchase;
  return (
    <svg viewBox="0 0 360 200" className={className} aria-hidden>
      <Scene />
    </svg>
  );
}
