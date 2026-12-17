"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Stars, StarInput } from "./Stars";
import { btn, Eyebrow } from "@/components/ui/primitives";
import { api, useApi } from "@/lib/api";
import { useStore } from "@/lib/store";

export type ReviewsData = {
  count: number;
  average: number;
  breakdown: number[];
  reviews: { id: string; name: string; rating: number; text: string; createdAt: string; edited: boolean; mine: boolean }[];
};

export function useReviews(project: string) {
  return useApi<ReviewsData>(`/api/reviews?project=${encodeURIComponent(project)}`);
}

/** One-line summary under the photos: stars, count, jump to reviews. */
export function RatingSummary({ data }: { data: ReviewsData | null }) {
  if (!data) return <span className="h-5 w-40 rounded skeleton" />;
  return (
    <a href="#reviews" className="inline-flex items-center gap-2 text-sm hover:text-terracotta">
      {data.count ? (
        <>
          <Stars value={data.average} size={15} />
          <span className="font-semibold tabular">{data.average.toFixed(1)}</span>
          <span className="text-charcoal/60">
            ({data.count} {data.count === 1 ? "review" : "reviews"})
          </span>
        </>
      ) : (
        <>
          <Stars value={0} size={15} />
          <span className="text-charcoal/65">No reviews yet · Be the first</span>
        </>
      )}
    </a>
  );
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Reviews and ratings from logged-in buyers. Nothing is seeded. */
export default function ProjectReviews({ project, name, state }: { project: string; name: string; state: ReturnType<typeof useReviews> }) {
  const user = useStore((s) => s.user);
  const { data, reload } = state;
  const mine = data?.reviews.find((r) => r.mine);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("Please pick a star rating.");
    if (text.trim().length < 10) return setError("Please write at least a short line (10 characters).");
    setBusy(true);
    setError("");
    try {
      await api("/api/reviews", { method: "POST", json: { project, rating, text } });
      await reload();
      setEditing(false);
      setDone(true);
      setText("");
      setRating(0);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    if (!mine) return;
    setRating(mine.rating);
    setText(mine.text);
    setEditing(true);
    setDone(false);
  };

  const list = data?.reviews ?? [];
  const shown = showAll ? list : list.slice(0, 4);
  const formOpen = user && (!mine || editing);

  return (
    <div id="reviews" className="scroll-mt-24 grid gap-6 lg:grid-cols-[340px_1fr] lg:gap-10">
      <div>
        <Eyebrow>Reviews and ratings</Eyebrow>
        <h2 className="font-serif text-[28px] leading-tight md:text-[32px]">What buyers say about {name}</h2>
        <div className="mt-5 rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
          {data && data.count > 0 ? (
            <>
              <div className="flex items-end gap-3">
                <span className="font-serif text-[44px] leading-none tabular">{data.average.toFixed(1)}</span>
                <div className="pb-1">
                  <Stars value={data.average} size={18} />
                  <p className="mt-1 text-xs text-charcoal/60">
                    {data.count} {data.count === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5">
                {data.breakdown.map((n, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-3 tabular text-charcoal/70">{5 - i}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-cement-light">
                      <motion.span className="block h-full rounded-full bg-gold" initial={{ width: 0 }} whileInView={{ width: `${(n / data.count) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.6 }} />
                    </span>
                    <span className="w-5 text-right tabular text-charcoal/60">{n}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-charcoal/70">No reviews yet. If you have visited or own a home here, your review helps the next buyer.</p>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-cement">Reviews come from logged-in PropGuroo users. We don&apos;t edit or pay for reviews.</p>
      </div>

      <div className="min-w-0">
        {/* write / edit */}
        {!user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
            <p className="text-[15px] text-charcoal">Visited this project? Share a rating and a few words.</p>
            <Link href={`/login?next=/project/${project}%23reviews`} className={btn.primary + " h-10 px-5 text-sm"}>
              Log in to review
            </Link>
          </div>
        ) : formOpen ? (
          <form onSubmit={submit} className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
            <p className="mb-2 text-sm font-semibold text-charcoal">{editing ? "Edit your review" : "Rate this project"}</p>
            <StarInput value={rating} onChange={setRating} />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="What did you like? What should the next buyer check? (location, build quality, builder, amenities)"
              className="mt-3 w-full resize-none rounded-xl border border-cement-light bg-white px-4 py-3 text-[15px] text-charcoal outline-none placeholder:text-cement focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
            />
            {error && <p role="alert" className="mt-1 text-sm text-terracotta-dark">{error}</p>}
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-cement">Shown as {user.name.split(" ")[0]}. Your phone number is never shown.</span>
              <div className="flex gap-2">
                {editing && (
                  <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full px-4 text-sm font-medium text-charcoal/70 hover:text-charcoal">
                    Cancel
                  </button>
                )}
                <button type="submit" disabled={busy} className={btn.primary + " h-10 px-5 text-sm"}>
                  {busy ? "Posting…" : editing ? "Save" : "Post review"}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-sage-soft px-5 py-4 text-sage">
            <p className="text-sm font-semibold">{done ? "Thanks, your review is live." : "You've reviewed this project."}</p>
            <button type="button" onClick={startEdit} className="text-sm font-semibold underline underline-offset-2">
              Edit your review
            </button>
          </div>
        )}

        {/* list */}
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((r) => (
              <motion.li key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[var(--radius-card)] bg-white p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy text-sm font-semibold text-limewash">{r.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-charcoal">
                      {r.name} {r.mine && <span className="font-normal text-cement">(you)</span>}
                    </p>
                    <p className="text-xs text-cement">
                      {fmt(r.createdAt)}
                      {r.edited ? " · edited" : ""}
                    </p>
                  </div>
                  <Stars value={r.rating} size={14} />
                </div>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-charcoal/85">{r.text}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {list.length > 4 && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-4 text-sm font-semibold text-terracotta">
            {showAll ? "Show fewer" : `Show all ${list.length} reviews`}
          </button>
        )}
      </div>
    </div>
  );
}
