import Link from "next/link";
import { Title, card } from "@/components/admin/ui";
import { CHECKS } from "@/lib/listing";
import { waitingListings } from "@/lib/server/listings";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

export default async function Reviews() {
  const me = await requireStaff();
  const list = await waitingListings();
  return (
    <>
      <Title sub={me.role === "admin" ? "Buyers see a property only after you approve it" : "Go through the checklist. Admin then approves or sends it back."}>Reviews</Title>
      <ul className="space-y-3">
        {list.map((r) => (
          <li key={r.slug}>
            <Link href={`/admin/reviews/${r.slug}`} prefetch={false} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 hover:ring-1 hover:ring-charcoal/30">
              <span className="min-w-0"><b className="block [overflow-wrap:anywhere]">{r.name}</b><span className="text-sm text-charcoal/70">{r.company}. Sent {fmt(r.submitted_at)}{r.by && ` by ${r.by}`}</span></span>
              <span className="flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full bg-sand-soft px-2.5 py-1 text-mud">{r.isLive ? "Change to a live property" : "New property"}</span><span className="rounded-full bg-navy/10 px-2.5 py-1 text-navy">{r.checks} of {Object.keys(CHECKS).length} checks done</span></span>
            </Link>
          </li>
        ))}
        {!list.length && <li className={`${card} text-sm text-charcoal/70`}>Nothing is waiting for review.</li>}
      </ul>
    </>
  );
}
