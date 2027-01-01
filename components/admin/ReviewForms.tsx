"use client";

import { useActionState, useState, useTransition } from "react";
import { approveAction, checkAction, onSiteAction, returnAction, type FormState } from "@/app/admin/actions";
import { CHECKS } from "@/lib/listing";
import { card, input, outline, primary } from "./ui";

const Problem = ({ children }: { children?: string }) => (children ? <p role="alert" className="text-sm text-terracotta-dark">{children}</p> : null);

export function Checklist({ slug, rev, done, children }: { slug: string; rev: number; done: Record<string, string>; children?: React.ReactNode }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <section className={`${card} space-y-3`}>
      <h2 className="font-serif text-xl">Checklist</h2>
      <p className="text-sm"><a href="https://rera.karnataka.gov.in" target="_blank" rel="noreferrer" className="underline">Open the Karnataka RERA site</a></p>
      <ul className="space-y-1">
        {Object.entries(CHECKS).map(([k, label]) => (
          <li key={k}>
            <label className="flex min-h-11 items-start gap-3 py-2 text-sm">
              <input type="checkbox" checked={k in done} disabled={busy} onChange={(e) => { const on = e.target.checked; start(async () => setError((await checkAction(slug, rev, k, on)).error)); }} className="mt-0.5 size-4 shrink-0 accent-terracotta" />
              <span>{label}{done[k] && <span className="block text-xs text-charcoal/65">{done[k]}</span>}</span>
            </label>
          </li>
        ))}
      </ul>
      <Problem>{error}</Problem>
      {children}
    </section>
  );
}

export function Approve({ slug, rev, ready }: { slug: string; rev: number; ready: boolean }) {
  const [s, act, busy] = useActionState<FormState, FormData>(approveAction, {});
  return (
    <form action={act} className="space-y-2 border-t border-cement-light pt-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rev" value={rev} />
      <button disabled={busy || !ready} className={primary}>{busy ? "Approving…" : "Approve and show to buyers"}</button>
      {!ready && <p className="text-xs text-charcoal/65">Tick all four checks first.</p>}
      <Problem>{s.error}</Problem>
    </form>
  );
}

export interface Field {
  key: string;
  label: string;
  value: string;
  /** what is live now, when it differs */
  was?: string;
}
/** All fields, each with room for a reason. Without `decide` it is read only. */
export function Fields({ slug, rev, fields, decide, compare }: { slug: string; rev: number; fields: Field[]; decide: boolean; compare: boolean }) {
  const [s, act, busy] = useActionState<FormState, FormData>(returnAction, {});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const n = Object.values(notes).filter((v) => v.trim()).length;
  return (
    <form action={act} className={card}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rev" value={rev} />
      <h2 className="font-serif text-xl">{compare ? "Changes are marked" : "New property"}</h2>
      <dl className="mt-2 divide-y divide-cement-light">
        {fields.map((f) => (
          <div key={f.key} className="grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-charcoal/65">{f.label}{f.was !== undefined && <span className="ml-2 rounded-full bg-sand-soft px-2 py-0.5 text-xs font-semibold text-mud">{f.was === "New" || f.was === "Removed" ? f.was : "Changed"}</span>}</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">
              {/^https?:/.test(f.value) ? <a href={f.value} target="_blank" rel="noreferrer" className="underline">{f.value}</a> : f.value || <span className="text-charcoal/50">Empty</span>}
              {f.was !== undefined && f.was !== "New" && f.was !== "Removed" && <span className="mt-1 block text-charcoal/65">Now on the website: {f.was}</span>}
              {decide && f.was !== "Removed" && (f.key in notes
                ? <input name={`note.${f.key}`} aria-label={`What to fix in ${f.label}`} placeholder="What should the builder fix?" maxLength={300} autoFocus value={notes[f.key]} onChange={(e) => setNotes({ ...notes, [f.key]: e.target.value })} className={`${input} mt-2`} />
                : <button type="button" onClick={() => setNotes({ ...notes, [f.key]: "" })} aria-label={`Ask to fix ${f.label}`} className="block min-h-9 text-xs text-charcoal/65 underline">Ask to fix</button>)}
            </dd>
          </div>
        ))}
      </dl>
      {decide && (
        <div className="mt-3 space-y-2 border-t border-cement-light pt-4">
          <button disabled={busy || !n} className={outline}>{busy ? "Sending…" : n ? `Send back with ${n} reason${n > 1 ? "s" : ""}` : "Send back"}</button>
          {!n && <p className="text-xs text-charcoal/65">Use “Ask to fix” beside a field to write the reason.</p>}
          <Problem>{s.error}</Problem>
        </div>
      )}
    </form>
  );
}

export function OnSite({ slug, reason }: { slug: string; /** set when it was taken down */ reason?: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(onSiteAction, {});
  return (
    <section className={`${card} mt-5 max-w-xl`}>
      <h2 className="font-serif text-xl">{reason ? "Taken off the website" : "Take off the website"}</h2>
      {reason && <p className="mt-1 text-sm [overflow-wrap:anywhere]">{reason}</p>}
      <form action={act} className="mt-3 space-y-3">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="do" value={reason ? "back" : "down"} />
        {!reason && <label className="block text-sm font-medium">Reason, sent to the builder<input name="reason" required minLength={5} maxLength={300} className={`${input} mt-1`} /></label>}
        <button disabled={busy} className={outline}>{reason ? "Put back on the website" : "Take it down now"}</button>
        <Problem>{s.error}</Problem>
      </form>
    </section>
  );
}

export function History({ rows }: { rows: { id: number; at: string; result: string; by: string | null; notes: string[] }[] }) {
  if (!rows.length) return null;
  return (
    <section className={`${card} mt-5`}>
      <h2 className="font-serif text-xl">History</h2>
      <ol className="mt-2 divide-y divide-cement-light text-sm">
        {rows.map((h) => <li key={h.id} className="py-3"><b className="first-letter:uppercase inline-block">{h.result}</b>, {h.at}{h.by && `, ${h.by}`}{h.notes.map((n, i) => <span key={i} className="block text-charcoal/70 [overflow-wrap:anywhere]">{n}</span>)}</li>)}
      </ol>
    </section>
  );
}
