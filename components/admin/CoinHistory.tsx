import { signed, movement } from "@/lib/coins";
import { knownProject } from "@/lib/data";
import type { Movement } from "@/lib/server/coins";
import { fmt, fmtDay, isoDay } from "@/lib/server/time";
import Link from "next/link";
import { outline } from "./ui";

/** Newest first. `href` is the page's address with everything except the page number. */
export default function CoinHistory({ rows, more, page, href }: { rows: Movement[]; more: boolean; page: number; href: string }) {
  return (
    <>
      <ul className="divide-y divide-cement-light text-sm">
        {rows.map((m) => {
          const buyers = m.kind === "like" || m.kind === "review" || m.kind === "visit";
          return (
            <li key={m.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="[overflow-wrap:anywhere]">{movement(m, m.project ? (knownProject(m.project)?.name ?? m.project) : undefined)}</p>
                <p className="text-charcoal/65">{buyers ? fmtDay(isoDay(new Date(m.at))) : fmt(m.at)}{m.kind === "property" && m.by && `, by ${m.by}`}</p>
              </div>
              <p className={`shrink-0 font-semibold tabular ${m.amount > 0 ? "text-[#46593b]" : ""}`}>{signed(m.amount)}</p>
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="text-sm text-charcoal/70">No coins have moved yet.</p>}
      {(more || page > 1) && (
        <div className="mt-4 flex justify-between gap-3">
          {page > 1 ? <Link prefetch={false} href={`${href}page=${page - 1}`} className={outline}>Newer</Link> : <span />}
          {more && <Link prefetch={false} href={`${href}page=${page + 1}`} className={outline}>Older</Link>}
        </div>
      )}
    </>
  );
}
