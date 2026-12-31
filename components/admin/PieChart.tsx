"use client";

import Link from "next/link";
import { useState } from "react";

/** Checked for colour-blind separation and contrast on white, including the last slice beside the first. Gray = Other or not assigned. */
const COLORS = ["#c2633a", "#2a5da8", "#4f9138", "#8a5bb0", "#b8860b"];
const GRAY = "#8e8c87";
const R = 90;
const at = (t: number, r = R) => [100 + r * Math.sin(t * 2 * Math.PI), 100 - r * Math.cos(t * 2 * Math.PI)].map((n) => n.toFixed(2)).join(" ");

export interface PieSlice {
  key: string;
  label: string;
  n: number;
  color: number | null;
  href: string;
}

/** The list beside the pie carries every name and number, so nothing depends on colour or hovering. */
export default function PieChart({ slices, total, unit, selected }: { slices: PieSlice[]; total: number; unit: string; selected?: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const grays = slices.filter((s) => s.color === null);
  const fill = (s: PieSlice) => (s.color === null ? (grays.indexOf(s) ? "#bdbab4" : GRAY) : COLORS[s.color % COLORS.length]);
  const pct = (n: number) => `${Math.round((n / total) * 1000) / 10}%`;
  let sum = 0;
  const arcs = slices.map((s) => {
    const a = sum / total;
    sum += s.n;
    return { s, a, b: sum / total };
  });
  const tip = arcs.find((x) => x.s.key === hover);
  const dim = (k: string) => (hover ? hover !== k : selected ? selected !== k : false);
  return (
    <div>
      <div className="relative mx-auto w-full max-w-[210px]">
        <svg viewBox="0 0 200 200" aria-hidden className="block w-full">
          {arcs.map(({ s, a, b }) => (
            <Link key={s.key} href={s.href} prefetch={false} scroll={false} tabIndex={-1} className="!outline-none" onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)}>
              {b - a > 0.9999 ? (
                <circle cx="100" cy="100" r={R} fill={fill(s)} />
              ) : (
                <path d={`M100 100 L${at(a)} A${R} ${R} 0 ${b - a > 0.5 ? 1 : 0} 1 ${at(b)} Z`} fill={fill(s)} stroke="#fff" strokeWidth="2" strokeLinejoin="round" opacity={dim(s.key) ? 0.35 : 1} className="transition-opacity" />
              )}
            </Link>
          ))}
        </svg>
        {tip && (
          <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-charcoal px-3 py-2 text-xs text-white shadow-lift" style={{ left: `${Number(at((tip.a + tip.b) / 2, 55).split(" ")[0]) / 2}%`, top: `${Number(at((tip.a + tip.b) / 2, 55).split(" ")[1]) / 2}%` }}>
            <b>{tip.s.n} {unit}</b>, {pct(tip.s.n)}<br />{tip.s.label}
          </span>
        )}
      </div>
      <ul className="mt-4 text-sm">
        {slices.map((s) => (
          <li key={s.key}>
            <Link href={s.href} prefetch={false} scroll={false} aria-current={selected === s.key ? "true" : undefined} onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)} className={`grid min-h-10 grid-cols-[12px_1fr_auto_3.4rem] items-center gap-2.5 rounded-lg px-2 hover:bg-limewash ${selected === s.key ? "bg-limewash font-semibold" : ""}`}>
              <span aria-hidden className="size-3 rounded-[3px]" style={{ background: fill(s) }} />
              <span className="truncate">{s.label}</span>
              <span className="tabular">{s.n}</span>
              <span className="text-right tabular text-charcoal/65">{pct(s.n)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
