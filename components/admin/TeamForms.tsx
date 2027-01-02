"use client";

import { useActionState, useEffect, useState } from "react";
import { addStaffAction, closeStaffAction } from "@/app/admin/actions";
import { card, input, outline, primary } from "./ui";

export default function TeamForms({ areas }: { areas: string[] }) {
  const [s, act, busy] = useActionState<{ error?: string; saved?: boolean }, FormData>(addStaffAction, {});
  const [role, setRole] = useState("bdm");
  // the form empties itself after saving, so the role goes back with it
  useEffect(() => setRole("bdm"), [s]);
  return (
    <form action={act} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Add or update a person</h2>
      <label className="block text-sm font-medium">Name<input name="name" required maxLength={80} className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Work email<input name="email" type="email" required className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Role<select name="role" value={role} onChange={(e) => setRole(e.target.value)} className={`${input} mt-1`}><option value="bdm">BDM</option><option value="admin">Admin, full access</option></select></label>
      {role === "bdm" && (
        <fieldset><legend className="mb-2 text-sm font-medium">Areas covered</legend><div className="grid grid-cols-2 gap-2">{areas.map((a) => <label key={a} className="flex min-h-8 items-center gap-2 text-sm"><input type="checkbox" name="areas" value={a} className="size-4 accent-terracotta" />{a}</label>)}</div></fieldset>
      )}
      {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
      {s.saved && <p role="status" className="text-sm text-[#46593b]">Saved. They can log in at /admin with this email.</p>}
      <button disabled={busy} className={primary}>Save person</button>
    </form>
  );
}

export function CloseAccount({ id, open, others }: { id: string; open: number; others: { id: string; name: string }[] }) {
  const [s, act, busy] = useActionState<{ error?: string }, FormData>(closeStaffAction, {});
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer py-1 underline">Close login</summary>
      <form action={act} className="mt-2 flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={id} />
        {open > 0 && <label className="font-medium">Move {open} open leads to<select name="to" required defaultValue="" className={`${input} mt-1`}><option value="" disabled>Choose</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}
        <button disabled={busy} className={outline}>Close login now</button>
        {s.error && <p role="alert" className="w-full text-terracotta-dark">{s.error}</p>}
      </form>
    </details>
  );
}
