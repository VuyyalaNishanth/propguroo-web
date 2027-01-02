"use client";

import { useActionState, useState } from "react";
import { targetAction } from "@/app/admin/actions";
import { keep } from "./keep";
import { card, input, primary } from "./ui";

export default function TargetForm({ month, staff }: { month: string; staff: { id: string; name: string; target_n: number | null; target_v: number | null }[] }) {
  const [s, act, busy] = useActionState<{ error?: string; saved?: boolean }, FormData>(targetAction, {});
  const [f, setF] = useState({ staff: "", bookings: "", value: "" });
  const pick = (id: string) => {
    const p = staff.find((x) => x.id === id);
    setF({ staff: id, bookings: p?.target_n?.toString() ?? "", value: p?.target_v?.toString() ?? "" });
  };
  return (
    <form action={act} onSubmit={keep(act)} className={`${card} mt-7 space-y-4`}>
      <h2 className="font-serif text-xl">Set a target</h2>
      <input type="hidden" name="month" value={month} />
      <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">BDM<select name="staff" required value={f.staff} onChange={(e) => pick(e.target.value)} className={`${input} mt-1`}><option value="" disabled>Choose</option>{staff.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="text-sm font-medium">Bookings<input name="bookings" required inputMode="numeric" pattern="[0-9]+" value={f.bookings} onChange={(e) => setF({ ...f, bookings: e.target.value })} className={`${input} mt-1`} /></label>
        <label className="text-sm font-medium">Value, in lakh<input name="value" required inputMode="decimal" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} placeholder="500 means ₹5 Cr" className={`${input} mt-1`} /></label>
        <button disabled={busy} className={primary}>Save target</button>
      </div>
      {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
      {s.saved && <p role="status" className="text-sm text-[#46593b]">Target saved.</p>}
    </form>
  );
}
