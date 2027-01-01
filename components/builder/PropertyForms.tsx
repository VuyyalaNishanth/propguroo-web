"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { createAction, discardAction, unitsLeftAction } from "@/app/builder/actions";
import { card, input, outline, primary } from "@/components/admin/ui";

const Problem = ({ children }: { children?: string }) => (children ? <p role="alert" className="text-sm text-terracotta-dark">{children}</p> : null);

export function NewProperty() {
  const [s, act, busy] = useActionState<FormState, FormData>(createAction, {});
  return (
    <form action={act} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Add a property</h2>
      <p className="text-sm text-charcoal/70">Keep the RERA number, prices, photos and RERA certificate ready. You can stop and continue later.</p>
      <label className="block text-sm font-medium">Project name<input name="name" required minLength={3} maxLength={80} className={`${input} mt-1`} /></label>
      <Problem>{s.error}</Problem>
      <button disabled={busy} className={primary}>{busy ? "Opening…" : "Start"}</button>
    </form>
  );
}

export function UnitsLeft({ slug, unit, label, left }: { slug: string; unit: string; label: string; left: number }) {
  const [s, act, busy] = useActionState<FormState, FormData>(unitsLeftAction, {});
  const [v, setV] = useState(String(left));
  return (
    <form action={act} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="unit" value={unit} />
      <span className="min-w-0 text-sm [overflow-wrap:anywhere]">{label}</span>
      <span className="flex items-center gap-2">
        <input name="left" inputMode="numeric" aria-label={`Units left, ${label}`} value={v} onChange={(e) => setV(e.target.value)} className={`${input} !w-20 text-right tabular`} />
        <span className="text-sm text-charcoal/65">left</span>
        <button disabled={busy || v.trim() === String(left)} className={outline}>{busy ? "Saving…" : "Save"}</button>
      </span>
      {s.error && <span className="basis-full"><Problem>{s.error}</Problem></span>}
    </form>
  );
}

export function Discard({ slug, isLive }: { slug: string; isLive: boolean }) {
  const [s, act, busy] = useActionState<FormState, FormData>(discardAction, {});
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-2 underline">{isLive ? "Delete these changes" : "Delete this property"}</summary>
      <form action={act} className="mt-2 space-y-2">
        <input type="hidden" name="slug" value={slug} />
        <p>{isLive ? "The version on the website stays as it is." : "Everything you entered is removed. This cannot be undone."}</p>
        <button disabled={busy} className={outline}>Delete now</button>
        <Problem>{s.error}</Problem>
      </form>
    </details>
  );
}
