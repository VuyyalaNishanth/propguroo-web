"use client";

import { useActionState, useState } from "react";
import { forecastAction } from "@/app/admin/actions";
import { card, input, outline } from "./ui";

export default function ForecastForm({ no, forecast, month, min, deal }: { no: number; forecast: string; month: string; min: string; deal: number | null }) {
  const [s, act, busy] = useActionState<{ error?: string; saved?: boolean }, FormData>(forecastAction, {});
  const [f, setF] = useState({ forecast, month, deal: deal ? String(deal) : "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  return (
    <form action={act} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Deal forecast</h2>
      <input type="hidden" name="no" value={no} />
      <input type="hidden" name="forecast" value={f.forecast} />
      <div role="group" aria-label="Forecast" className="flex flex-wrap gap-2">
        {[["", "Too early"], ["bucket", "Likely to close"], ["commit", "I commit to close"]].map(([v, label]) => (
          <button key={v} type="button" aria-pressed={f.forecast === v} onClick={() => setF((x) => ({ ...x, forecast: v }))} className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${f.forecast === v ? "border-navy bg-navy text-limewash" : "border-charcoal/25 bg-white"}`}>{label}</button>
        ))}
      </div>
      {f.forecast && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Closing month<input type="month" name="month" required min={min} value={f.month} onChange={set("month")} className={`${input} mt-1`} /></label>
          <label className="text-sm font-medium">Price, in lakh<input name="deal" required inputMode="decimal" value={f.deal} onChange={set("deal")} placeholder="166" className={`${input} mt-1`} /></label>
        </div>
      )}
      {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
      <button disabled={busy} className={`${outline} w-full`}>{busy ? "Saving…" : "Save forecast"}</button>
    </form>
  );
}
