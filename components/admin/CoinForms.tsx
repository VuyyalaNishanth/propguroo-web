"use client";

import { useActionState, useEffect, useState } from "react";
import { coinAmountsAction, coinCorrectionAction, type FormState } from "@/app/admin/actions";
import { RULES, type Rule } from "@/lib/coins";
import { keep } from "./keep";
import { card, input, outline, primary } from "./ui";

const Result = ({ s, done }: { s: FormState; done: string }) => (s.error ? <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p> : s.saved ? <p role="status" className="text-sm text-[#46593b]">{done}</p> : null);

/** `id` belongs to one filled-in form: sending it twice moves the coins once. */
export function CorrectionForm({ id, builders, chosen }: { id: string; builders: { id: string; name: string }[]; chosen: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(coinCorrectionAction, {});
  const empty = { company: chosen, do: "add", amount: "", reason: "" };
  const [v, setV] = useState(empty);
  useEffect(() => setV((x) => ({ ...x, company: chosen || x.company })), [chosen]);
  useEffect(() => {
    if (s.saved) setV((x) => ({ ...x, amount: "", reason: "" }));
  }, [s]);
  return (
    <form action={act} onSubmit={keep(act)} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Correct a balance</h2>
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-medium">Builder<select name="company" required value={v.company} onChange={(e) => setV({ ...v, company: e.target.value })} className={`${input} mt-1`}><option value="" disabled>Choose</option>{builders.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <fieldset className="flex gap-5 text-sm">
        <legend className="sr-only">Add or take away</legend>
        {[["add", "Add coins"], ["take", "Take coins away"]].map(([k, l]) => <label key={k} className="flex min-h-8 items-center gap-2"><input type="radio" name="do" value={k} checked={v.do === k} onChange={() => setV({ ...v, do: k })} className="size-4 accent-terracotta" />{l}</label>)}
      </fieldset>
      <label className="block text-sm font-medium">Coins<input name="amount" required inputMode="numeric" pattern="[0-9]+" maxLength={6} value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Reason, shown to the builder<input name="reason" required minLength={5} maxLength={200} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} className={`${input} mt-1`} /></label>
      <Result s={s} done="Saved." />
      <button disabled={busy || !builders.length} className={primary}>Save correction</button>
    </form>
  );
}

export function AmountsForm({ now }: { now: Record<Rule, number> }) {
  const [s, act, busy] = useActionState<FormState, FormData>(coinAmountsAction, {});
  const keys = Object.keys(RULES) as Rule[];
  const [v, setV] = useState(Object.fromEntries(keys.map((k) => [k, String(now[k])])));
  return (
    <form action={act} onSubmit={keep(act)} className={`${card} space-y-4`}>
      <div><h2 className="font-serif text-xl">Coin amounts</h2><p className="mt-1 text-sm text-charcoal/70">For new movements only. 0 switches a line off.</p></div>
      {keys.map((k) => (
        <label key={k} className="flex items-center justify-between gap-4 text-sm"><span>{RULES[k].label}<span className="block text-charcoal/65">{RULES[k].spend ? "Builder pays" : "Builder gets"}</span></span><input name={k} required inputMode="numeric" pattern="[0-9]+" maxLength={5} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={`${input} !w-24 shrink-0 text-right tabular`} /></label>
      ))}
      <Result s={s} done="Saved." />
      <button disabled={busy} className={outline}>Save amounts</button>
    </form>
  );
}
