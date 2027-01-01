"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { acceptAction, addMemberAction, removeMemberAction, visitAction } from "@/app/builder/actions";
import { card, input, outline, primary } from "@/components/admin/ui";

const Problem = ({ children }: { children?: string }) => (children ? <p role="alert" className="text-sm text-terracotta-dark">{children}</p> : null);

export function AnswerForms({ no, opened, canDispute, enquired, today }: { no: number; /** already accepted by silence */ opened: boolean; canDispute: boolean; enquired: string; today: string }) {
  const router = useRouter();
  const [s, act, busy] = useActionState<FormState, FormData>(acceptAction, {});
  const [dispute, setDispute] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(undefined);
    try {
      const r = await fetch("/builder/dispute", { method: "POST", body: new FormData(e.currentTarget) });
      if (r.ok) return router.refresh();
      setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "This could not be sent. Please try again.");
    } catch {
      setError("This could not be sent. Check the internet connection.");
    } finally {
      setSending(false);
    }
  }
  if (dispute)
    return (
      <form onSubmit={send} className="mt-3 space-y-3">
        <input type="hidden" name="no" value={no} />
        <p className="text-sm">Show us that you knew this buyer before {enquired}. PropGuroo will compare the records and decide.</p>
        <label className="block text-sm font-medium">Date on your proof<input type="date" name="date" required max={today} className={`${input} mt-1`} /></label>
        <label className="block text-sm font-medium">How did this buyer reach you first?<input name="note" required minLength={5} maxLength={1000} className={`${input} mt-1`} /></label>
        <label className="block text-sm font-medium">Proof, PDF or photo up to 10 MB<input type="file" name="proof" required accept="application/pdf,image/jpeg,image/png" className="mt-1 block w-full text-sm" /></label>
        <Problem>{error}</Problem>
        <div className="flex flex-wrap gap-3"><button disabled={sending} className={primary}>{sending ? "Sending…" : "Send dispute"}</button><button type="button" onClick={() => setDispute(false)} className={outline}>Back</button></div>
      </form>
    );
  return (
    <form action={act} className="mt-2 space-y-3">
      <input type="hidden" name="no" value={no} />
      <p className="text-sm">{opened ? "The time to answer has passed, so this enquiry counts as accepted." : "The number opens when you accept. PropGuroo is then recorded as the source of this buyer."}</p>
      <div className="flex flex-wrap gap-3"><button disabled={busy} className={primary}>{opened ? "Open the number" : "Accept enquiry"}</button>{canDispute && <button type="button" onClick={() => setDispute(true)} className={outline}>Already our lead</button>}</div>
      {canDispute && <p className="text-xs">A dispute needs proof dated before {enquired}.</p>}
      <Problem>{s.error}</Problem>
    </form>
  );
}

export function VisitForm({ no, at, today }: { no: number; at: string; today: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(visitAction, {});
  const [other, setOther] = useState(false);
  if (s.saved && other) return <p role="status" className="mt-3 text-sm text-[#46593b]">Sent. PropGuroo will check this time with the buyer.</p>;
  return (
    <form action={act} className="mt-3 space-y-3">
      <input type="hidden" name="no" value={no} />
      <input type="hidden" name="at" value={at} />
      <input type="hidden" name="do" value={other ? "suggest" : "confirm"} />
      {other && <div className="grid grid-cols-2 gap-3"><label className="text-sm font-medium">Date<input type="date" name="date" required min={today} className={`${input} mt-1`} /></label><label className="text-sm font-medium">Time<input type="time" name="time" required className={`${input} mt-1`} /></label></div>}
      <div className="flex flex-wrap gap-3"><button disabled={busy} className={primary}>{other ? "Send this time" : "Confirm"}</button><button type="button" onClick={() => setOther(!other)} className={outline}>{other ? "Back" : "Suggest another time"}</button></div>
      <Problem>{s.error}</Problem>
    </form>
  );
}

export function MemberForm() {
  const [s, act, busy] = useActionState<FormState, FormData>(addMemberAction, {});
  return (
    <form action={act} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Add a person</h2>
      <label className="block text-sm font-medium">Name<input name="name" required maxLength={80} className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Work email<input name="email" type="email" required className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Role<select name="role" defaultValue="member" className={`${input} mt-1`}><option value="member">Member</option><option value="owner">Owner, can also manage the team</option></select></label>
      <Problem>{s.error}</Problem>
      {s.saved && <p role="status" className="text-sm text-[#46593b]">Saved. They can log in with this email.</p>}
      <button disabled={busy} className={primary}>Save person</button>
    </form>
  );
}

export function RemoveMember({ id, name }: { id: string; name: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(removeMemberAction, {});
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer py-1 underline">Remove</summary>
      <form action={act} className="mt-2 space-y-2"><input type="hidden" name="id" value={id} /><p>{name} will be logged out at once.</p><button disabled={busy} className={outline}>Remove now</button><Problem>{s.error}</Problem></form>
    </details>
  );
}
