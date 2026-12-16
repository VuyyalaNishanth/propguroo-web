"use client";

import { IEye } from "@/components/ui/Icons";
import { compactCount, useViews } from "@/lib/api";

/** Eye + real view count from /api/views. Counts start at 0; nothing is seeded. */
export default function ViewCount({ slug, className = "" }: { slug: string; className?: string }) {
  const n = useViews(slug);
  if (n === null) return null;
  return (
    <span className={`inline-flex items-center gap-1 tabular ${className}`} title={`${n.toLocaleString("en-IN")} ${n === 1 ? "view" : "views"}`} aria-label={`${n} ${n === 1 ? "view" : "views"}`}>
      <IEye size={14} /> {compactCount(n)}
    </span>
  );
}
