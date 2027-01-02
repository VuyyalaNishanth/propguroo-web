"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { bookingAction, commissionAction, type FormState } from "@/app/admin/actions";
import { MAX_AGREEMENT_MB, type Commission } from "@/lib/booking";
import { input, outline, primary } from "./ui";

const Problem = ({ s }: { s: FormState }) => (s.error ? <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p> : null);

/** Confirm for the builder, or cancel: both need a reason. */
export function BookingStep({ no, rev, step }: { no: number; rev: number; step: "confirm" | "cancel" }) {
  const [s, act, busy] = useActionState<FormState, FormData>(bookingAction, {});
  const [why, setWhy] = useState("");
  const yes = step === "confirm";
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-2 underline">{yes ? "Confirm for the builder" : "Cancel this booking"}</summary>
      <form action={act} className="mt-2 max-w-md space-y-3">
        <input type="hidden" name="no" value={no} /><input type="hidden" name="rev" value={rev} /><input type="hidden" name="step" value={step} />
        <label className="block font-medium">{yes ? "How did the builder confirm it?" : "Why is it cancelled?"}<input name="why" required minLength={5} maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} className={`${input} mt-1`} /></label>
        {!yes && <p className="text-charcoal/70">The lead goes back to Negotiation, and no longer counts as a sale.</p>}
        <Problem s={s} />
        <button disabled={busy} className={yes ? primary : outline}>{yes ? "Confirm booking" : "Cancel booking now"}</button>
      </form>
    </details>
  );
}

export function CommissionForm({ no, state, amount, today }: { no: number; state: Commission; amount: number | null; today: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(commissionAction, {});
  const [v, setV] = useState({ amount: amount?.toString() ?? "", date: today });
  const undo = state !== "due" && <button name="step" value={`undo-${state}`} formNoValidate disabled={busy} className="min-h-11 text-sm underline">{state === "paid" ? "Not received after all" : "Not claimed after all"}</button>;
  return (
    <form action={act} className="space-y-3">
      <input type="hidden" name="no" value={no} />
      {state === "due" && <label className="block text-sm font-medium">Commission, in rupees<input name="amount" required inputMode="numeric" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} className={`${input} mt-1`} /></label>}
      {state === "claimed" && <label className="block text-sm font-medium">Money arrived on<input type="date" name="date" required max={today} value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} className={`${input} mt-1`} /></label>}
      <Problem s={s} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {state === "due" && <button name="step" value="claim" disabled={busy} className={primary}>I claimed it</button>}
        {state === "claimed" && <button name="step" value="paid" disabled={busy} className={primary}>Mark as paid</button>}
        {undo}
      </div>
    </form>
  );
}

export function AgreementFile({ id, has }: { id: string; has: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function send(file?: File) {
    if (!file) return;
    setError(undefined);
    if (file.size > MAX_AGREEMENT_MB * 1024 * 1024) return setError(`The file is larger than ${MAX_AGREEMENT_MB} MB.`);
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const r = await fetch(`/admin/agreement/${id}`, { method: "POST", body });
      if (r.ok) router.refresh();
      else setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "This could not be uploaded. Please try again.");
    } catch {
      setError("This could not be uploaded. Check the internet connection.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {has ? <a href={`/admin/agreement/${id}`} className="py-1 font-semibold underline">Download the signed agreement</a> : <span className="text-charcoal/70">The signed agreement is not uploaded yet.</span>}
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className={outline}>{busy ? "Uploading…" : has ? "Replace" : "Upload agreement"}</button>
        <input ref={ref} type="file" aria-label="Signed agreement" accept="application/pdf,image/jpeg,image/png" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void send(f); }} />
      </div>
      {error && <p role="alert" className="mt-2 text-terracotta-dark">{error}</p>}
    </div>
  );
}
