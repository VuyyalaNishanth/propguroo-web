"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { answerBookingAction, recordBookingAction } from "@/app/builder/actions";
import BookingFields, { type BookingStart } from "@/components/admin/BookingFields";
import { keep } from "@/components/admin/keep";
import { input, outline, primary } from "@/components/admin/ui";

const Problem = ({ s }: { s: FormState }) => (s.error ? <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p> : null);

export function AnswerBooking({ no, rev }: { no: number; rev: number }) {
  const [s, act, busy] = useActionState<FormState, FormData>(answerBookingAction, {});
  const [wrong, setWrong] = useState(false);
  const [note, setNote] = useState("");
  return (
    <form action={act} className="mt-3 space-y-3">
      <input type="hidden" name="no" value={no} /><input type="hidden" name="rev" value={rev} /><input type="hidden" name="do" value={wrong ? "question" : "confirm"} />
      {wrong && <label className="block text-sm font-medium">What is wrong?<input name="note" required minLength={5} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={`${input} mt-1`} /></label>}
      <Problem s={s} />
      <div className="flex flex-wrap gap-3"><button disabled={busy} className={primary}>{wrong ? "Tell PropGuroo" : "Confirm booking"}</button><button type="button" onClick={() => setWrong(!wrong)} className={outline}>{wrong ? "Back" : "Something is wrong"}</button></div>
    </form>
  );
}

export function RecordBooking({ no, start, today }: { no: number; start: BookingStart; today: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(recordBookingAction, {});
  return (
    <details className="mt-6 border-t border-cement-light pt-4">
      <summary className="cursor-pointer py-1 font-serif text-lg">This buyer booked a home</summary>
      <form action={act} onSubmit={keep(act)} className="mt-3 space-y-4">
        <input type="hidden" name="no" value={no} />
        <BookingFields start={start} today={today} property />
        <Problem s={s} />
        <button disabled={busy} className={primary}>Record booking</button>
      </form>
    </details>
  );
}
