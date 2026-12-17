"use client";

import { BUILDERS, type Builder, type BuildingStyle } from "@/lib/builders";

/**
 * Builders spin wheel (Bhargav's sketch, 16 Dec 2026).
 *
 * `bend` 0 → 1: at 0 each builder's towers stand in a normal skyline; as it grows the whole skyline
 * bends upward round a circle (like bending a strip of card) until, at 1, it closes into one ring with
 * the towers seen from above, roofs facing out. Brigade sits at the top, then clockwise Sobha,
 * Brik & Boly, Sattva and Prestige. In the middle is the PropGuroo mark as a hub, with a pointer at
 * 12 o'clock and spokes out to the ring. `spin` turns the ring (degrees); the hub stays still.
 *
 * Towers are stylised in the site palette; they are not the builders' own buildings or logos.
 */

const C = 300; // centre of the 600 × 600 drawing
const RI = 165; // ring: inner radius (where tower bases sit)
const RH = 78; // ring: tower height once bent
const GROUND = 455; // skyline ground line
const SKY_W = 560; // skyline width
const PER = 4; // towers per builder
const SEG = 360 / BUILDERS.length; // 72° per builder
const TOWER = 14.5; // degrees per tower
const GAP = (SEG - PER * TOWER) / PER; // spacing so builders read as groups

export const SEGMENT_DEG = SEG;

const FILL: Record<BuildingStyle, { body: string; line: string }> = {
  stripes: { body: "#3A3936", line: "#F5F2EC" }, // Brigade: tall slabs, vertical fins
  grid: { body: "#D9B98A", line: "#7A5C43" }, // Sobha: window grid
  pods: { body: "#8A6A50", line: "#EFE4D4" }, // Brik & Boly: rounded tops
  zigzag: { body: "#7C9170", line: "#E6EBE1" }, // Sattva: sawtooth roofs
  bands: { body: "#243049", line: "#A57B45" }, // Prestige: horizontal bands
};

const SKY_H: Record<BuildingStyle, number[]> = {
  stripes: [232, 270, 250, 214],
  grid: [168, 196, 150, 182],
  pods: [128, 160, 142, 116],
  zigzag: [176, 150, 204, 166],
  bands: [214, 240, 196, 226],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Tower {
  b: Builder;
  bi: number;
  j: number;
  /** ring angle of the tower's centre, degrees clockwise from 12 o'clock */
  deg: number;
}

const TOWERS: Tower[] = BUILDERS.flatMap((b, bi) =>
  Array.from({ length: PER }, (_, j) => ({ b, bi, j, deg: bi * SEG - SEG / 2 + GAP / 2 + j * (TOWER + GAP) + TOWER / 2 })),
);

/** A tower in its own frame: base centred on (0,0), growing up (−y). wb/wt = base/top width. */
function TowerShape({ style, wb, wt, h, j, roofCurve }: { style: BuildingStyle; wb: number; wt: number; h: number; j: number; roofCurve: number }) {
  const { body, line } = FILL[style];
  const half = (y: number) => lerp(wb / 2, wt / 2, y / h); // half-width at height y
  const x = (f: number, y: number) => (f - 0.5) * 2 * half(y); // f 0..1 across the face at height y
  // outline; the roof edge bends with the ring (roofCurve > 0 bulges outward)
  let roof = `L${wt / 2} ${-h} Q0 ${-h - roofCurve} ${-wt / 2} ${-h}`;
  if (style === "pods") roof = `L${wt / 2} ${-h * 0.86} Q${wt / 2} ${-h - wt * 0.35} 0 ${-h - wt * 0.25} Q${-wt / 2} ${-h - wt * 0.35} ${-wt / 2} ${-h * 0.86}`;
  if (style === "zigzag") {
    const tooth = Math.min(16, h * 0.14);
    roof = `L${wt / 2} ${-h} L${wt / 4} ${-h - tooth} L0 ${-h} L${-wt / 4} ${-h - tooth} L${-wt / 2} ${-h}`;
  }
  const d = `M${-wb / 2} 0 L${wb / 2} 0 ${roof} Z`;

  const lines: React.ReactNode[] = [];
  if (style === "stripes")
    [0.2, 0.4, 0.6, 0.8].forEach((f, i) => lines.push(<line key={i} x1={x(f, 0)} y1={-2} x2={x(f, h - 4)} y2={-h + 4} stroke={line} strokeOpacity={0.35} strokeWidth={1.4} />));
  if (style === "bands")
    for (let y = 10; y < h - 4; y += 12) lines.push(<line key={y} x1={x(0.08, y)} y1={-y} x2={x(0.92, y)} y2={-y} stroke={line} strokeOpacity={0.7} strokeWidth={1.6} />);
  if (style === "grid")
    for (let y = 10; y < h - 8; y += 14)
      for (const f of [0.18, 0.5, 0.82]) {
        const w = 2 * half(y) * 0.2;
        lines.push(<rect key={`${y}-${f}`} x={x(f, y) - w / 2} y={-y - 8} width={w} height={8} fill={line} fillOpacity={0.45} rx={1} />);
      }
  if (style === "pods")
    [0.3, 0.5, 0.7].forEach((f, i) => lines.push(<line key={i} x1={x(f, 8)} y1={-8} x2={x(f, h * 0.8)} y2={-h * 0.8} stroke={line} strokeOpacity={0.5} strokeWidth={2.2} strokeLinecap="round" />));
  if (style === "zigzag")
    for (let y = 14; y < h - 6; y += 18) lines.push(<line key={y} x1={x(0.1, y)} y1={-y} x2={x(0.9, y)} y2={-y} stroke={line} strokeOpacity={0.45} strokeWidth={3} />);

  return (
    <g>
      <path d={d} fill={body} stroke="#2B2A28" strokeOpacity={0.25} strokeWidth={0.8} />
      {lines}
      {style !== "grid" && h > 60 && <rect x={x(0.62, h * 0.55) - 2} y={-h * 0.55 - 3} width={4} height={4} fill="#F3D9A4" opacity={0.8 - j * 0.12} />}
    </g>
  );
}

export default function BuilderSpinWheel({
  bend,
  spin = 0,
  selected = -1,
  className = "",
}: {
  bend: number;
  spin?: number;
  selected?: number;
  className?: string;
}) {
  const t = ease(Math.min(1, Math.max(0, bend)));
  const t1 = Math.max(t, 1e-4);

  // bending: a strip of length L curled into an arc of angle Φ, its middle held at the top
  const L = lerp(SKY_W, 2 * Math.PI * RI, t);
  const PHI = t1 * 2 * Math.PI;
  const rho = L / PHI;
  const topY = lerp(GROUND, C - RI, t);
  const cy = topY + rho;
  const towerW = (L * TOWER) / 360;
  const hub = Math.max(0, (t - 0.7) / 0.3);

  // a point on the strip at u (0..1, left → right)
  const place = (u: number) => {
    const phi = (u - 0.5) * PHI;
    return { x: C + rho * Math.sin(phi), y: cy - rho * Math.cos(phi), rot: (phi * 180) / Math.PI };
  };
  // skyline order: the strip's middle is Brigade (top of the ring); its ends meet at the bottom
  const uOf = (deg: number) => ((((deg + 180) % 360) + 360) % 360) / 360;

  return (
    <svg viewBox="0 0 600 600" className={`h-auto w-full overflow-visible ${className}`} role="img" aria-label="Our builders: Brigade, Sobha, Brik & Boly, Sattva and Prestige">
      {/* ring plate */}
      <circle cx={C} cy={C} r={RI + RH + 24} fill="#EFE4D4" opacity={0.75 * hub} />
      <circle cx={C} cy={C} r={RI + RH + 10} fill="none" stroke="#2B2A28" strokeOpacity={0.18 * hub} strokeWidth={1.2} />
      {/* skyline ground */}
      <line x1={20} x2={580} y1={GROUND} y2={GROUND} stroke="#2B2A28" strokeOpacity={0.25 * (1 - t)} strokeWidth={1.5} />

      <g transform={`rotate(${spin} ${C} ${C})`}>
        {/* spokes, on the builder boundaries */}
        {BUILDERS.map((_, i) => {
          const a = ((i * SEG - SEG / 2) * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={C + 58 * Math.sin(a)}
              y1={C - 58 * Math.cos(a)}
              x2={C + (RI - 4) * Math.sin(a)}
              y2={C - (RI - 4) * Math.cos(a)}
              stroke="#2B2A28"
              strokeOpacity={0.35 * hub}
              strokeWidth={2}
            />
          );
        })}
        <circle cx={C} cy={C} r={RI - 4} fill="none" stroke="#2B2A28" strokeOpacity={0.2 * hub} strokeWidth={1.2} />

        {TOWERS.map((tw) => {
          const p = place(uOf(tw.deg));
          const h = lerp(SKY_H[tw.b.style][tw.j], RH, t);
          const wt = towerW * ((rho + h) / rho);
          const dim = selected >= 0 && selected !== tw.bi;
          return (
            <g key={`${tw.bi}-${tw.j}`} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} opacity={dim ? 0.35 : 1} style={{ transition: "opacity .5s" }}>
              <TowerShape style={tw.b.style} wb={towerW} wt={wt} h={h} j={tw.j} roofCurve={(h * h) / (2 * rho)} />
            </g>
          );
        })}

        {/* builder names: above each group in the skyline, outside the ring once bent */}
        {BUILDERS.map((b, bi) => {
          const p = place(uOf(bi * SEG));
          const lift = lerp(Math.max(...SKY_H[b.style]) + 26, RH + 22, t);
          const on = selected === bi;
          return (
            <g key={b.slug} transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) translate(0 ${-lift})`}>
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={15}
                fontWeight={700}
                letterSpacing={2}
                fill={on ? "#C2633A" : "#2B2A28"}
                fillOpacity={selected >= 0 && !on ? 0.4 : 0.85}
                style={{ transition: "fill .4s, fill-opacity .4s" }}
              >
                {b.name.toUpperCase()}
              </text>
            </g>
          );
        })}
      </g>

      {/* hub: the PropGuroo mark, with the pointer at 12 o'clock (it does not turn) */}
      <g opacity={hub}>
        <path d={`M${C - 9} ${C - 50} L${C} ${C - RI + 2} L${C + 9} ${C - 50} Z`} fill="#C2633A" />
        <circle cx={C} cy={C} r={56} fill="#F5F2EC" stroke="#2B2A28" strokeOpacity={0.25} strokeWidth={1.5} />
        <g transform={`translate(${C - 48} ${C - 54}) scale(1.5)`} fill="none">
          <path d="M6 27 32 6l26 21" stroke="#0E182A" strokeWidth="5.5" strokeLinecap="square" />
          <circle cx="40" cy="44" r="12" stroke="#A57B45" strokeWidth="5" />
          <circle cx="21" cy="44" r="12" stroke="#0E182A" strokeWidth="5" />
          <path d="M33.1 53.8A12 12 0 0 1 28.7 48.1" stroke="#A57B45" strokeWidth="5" />
          <circle cx="19.5" cy="44" r="4" fill="#A57B45" />
          <circle cx="38.5" cy="44" r="4" fill="#A57B45" />
        </g>
      </g>
    </svg>
  );
}
