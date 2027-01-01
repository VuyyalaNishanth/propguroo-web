import Link from "next/link";
import type { ReactNode } from "react";
import { KIND, leadCode } from "@/lib/crm";
import { knownProject } from "@/lib/data";

export const card = "rounded-2xl bg-white p-5";
export const button = "inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50";
export const primary = `${button} bg-terracotta-dark text-white hover:bg-terracotta`;
export const outline = `${button} border border-charcoal/40 bg-white hover:border-charcoal`;
export const input = "h-11 w-full rounded-xl border border-charcoal/25 bg-white px-3 text-sm outline-none focus:border-terracotta";
export const th = "px-4 py-3 text-left text-xs font-semibold text-charcoal/65";
export const td = "px-4 py-3";

export function Title({ children, sub, right }: { children: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-serif text-[28px] leading-tight">{children}</h1>
        {sub && <p className="mt-1 text-sm text-charcoal/65">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

const TONE: Record<string, string> = {
  New: "bg-terracotta/15 text-terracotta-dark", "Visit booked": "bg-sage-soft text-[#46593b]", Booked: "bg-sage-soft text-[#46593b]", Negotiation: "bg-navy/10 text-navy", Lost: "bg-cement-light text-charcoal/70",
};
export const Pill = ({ children }: { children: string }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[children] ?? "bg-sand-soft text-mud"}`}>{children}</span>
);

/** What the buyer asked about, in words. */
export function about(l: { project: string | null; unit: string | null; service: string | null; city: string | null; kind: string }) {
  const p = l.project ? knownProject(l.project) : undefined;
  if (l.project) return [p?.name ?? l.project, p?.units.find((u) => u.slug === l.unit)?.label ?? l.unit].filter(Boolean).join(", ");
  return l.service ?? l.city ?? (l.kind === "upload" ? "No property yet" : KIND[l.kind] ?? l.kind);
}

/** No prefetch: opening a lead shows a phone number, and each view is logged. */
export const LeadLink = ({ no, children, className = "font-semibold hover:text-terracotta-dark" }: { no: number; children?: ReactNode; className?: string }) => (
  <Link prefetch={false} href={`/admin/leads/${no}`} className={className}>{children ?? leadCode(no)}</Link>
);
