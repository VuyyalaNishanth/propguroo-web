"use client";

import { useActionState, useState } from "react";
import { callAction } from "@/app/admin/actions";
import { RESULTS, STAGES, isClosed } from "@/lib/crm";
import BookingFields, { type BookingStart } from "./BookingFields";
import { keep } from "./keep";
import { card, input, primary } from "./ui";

export default function CallForm({ no, stage: current, today, closed, booking, property, builder }: { no: number; stage: string; today: string; closed: boolean; booking: BookingStart; property: boolean; /** who has to confirm a booking */ builder?: string }) {
  const [state, act, busy] = useActionState(callAction, {});
  const [result, setResult] = useState("");
  const [stage, setStage] = useState(current);
  const [f, setF] = useState({ note: "", lostReason: "", date: "", time: "" });
  const booked = current === "Booked";
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const pill = (on: boolean) => `min-h-11 rounded-xl border px-3 text-sm font-semibold ${on ? "border-navy bg-navy text-limewash" : "border-charcoal/25 bg-white"}`;
  return (
    <form action={act} onSubmit={keep(act)} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">How did the call go?</h2>
      <input type="hidden" name="no" value={no} />
      <input type="hidden" name="result" value={result} />
      <input type="hidden" name="stage" value={stage} />
      <div className="flex flex-wrap gap-2">{RESULTS.map((r) => <button key={r} type="button" aria-pressed={result === r} onClick={() => setResult(r)} className={pill(result === r)}>{r}</button>)}</div>
      {booked ? <p className="text-sm text-charcoal/70">This buyer has booked. An admin can cancel the booking if it falls through.</p> : <fieldset>
        <legend className="mb-2 text-sm font-medium">Stage</legend>
        <div className="flex flex-wrap gap-2">{STAGES.map((s) => <button key={s} type="button" aria-pressed={stage === s} onClick={() => setStage(s)} className={pill(stage === s)}>{s}</button>)}</div>
      </fieldset>}
      {stage === "Lost" && <label className="block text-sm font-medium">Why was it lost?<input name="lostReason" required value={f.lostReason} onChange={set("lostReason")} maxLength={200} className={`${input} mt-1`} /></label>}
      {stage === "Booked" && !booked && (
        <div className="space-y-3">
          <BookingFields start={booking} today={today} property={property} />
          {builder && <p className="text-xs text-charcoal/65">{builder} gets this to confirm. The lead moves to Booked when they do.</p>}
        </div>
      )}
      <label className="block text-sm font-medium">Note, only for PropGuroo<textarea name="note" value={f.note} onChange={set("note")} maxLength={1000} className={`${input} mt-1 h-20 py-2`} /></label>
      {!isClosed(stage) && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">{stage === "Visit booked" ? "Visit date" : "Next date"}<input type="date" name="date" min={today} value={f.date} onChange={set("date")} className={`${input} mt-1`} /></label>
            <label className="text-sm font-medium">Time<input type="time" name="time" value={f.time} onChange={set("time")} className={`${input} mt-1`} /></label>
          </div>
          <p className="text-xs text-charcoal/65">{result === "No answer" ? "Leave the date empty to try again in 2 hours." : "A next date is needed to save."}</p>
        </>
      )}
      {state.error && <p role="alert" className="text-sm text-terracotta-dark">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm text-[#46593b]">Saved.</p>}
      <button disabled={busy || !result} className={`${primary} w-full`}>{busy ? "Saving…" : closed ? "Save" : "Save call"}</button>
    </form>
  );
}
