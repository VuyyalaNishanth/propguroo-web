"use client";

import { useActionState, useState } from "react";
import { closeCompanyAction, companyAction, rulingAction, shareAction, type FormState } from "@/app/admin/actions";
import { keep } from "./keep";
import { card, input, outline, primary } from "./ui";

const Result = ({ s, done }: { s: FormState; done: string }) => (s.error ? <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p> : s.saved ? <p role="status" className="text-sm text-[#46593b]">{done}</p> : null);

export function ShareForm({ no, builder }: { no: number; builder: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(shareAction, {});
  return (
    <form action={act} className={`${card} space-y-3`}>
      <h2 className="font-serif text-xl">Share with {builder}</h2>
      <input type="hidden" name="no" value={no} />
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="agreed" value="yes" required className="mt-0.5 size-4 accent-terracotta" />The buyer agreed on a call to share their name and number with {builder}.</label>
      <Result s={s} done="Shared." />
      <button disabled={busy} className={outline}>Share with the builder</button>
    </form>
  );
}

export interface CompanyValues {
  id: string;
  name: string;
  agreement: string;
  hours: number;
  days: number;
  silence: boolean;
  commission: number | null;
  projects: string[];
}
export function CompanyForm({ company, projects, today }: { company?: CompanyValues; projects: { slug: string; name: string; takenBy: string | null }[]; today: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(companyAction, {});
  const [v, setV] = useState({ name: company?.name ?? "", agreement: company?.agreement ?? "", hours: String(company?.hours ?? 48), days: String(company?.days ?? 90), commission: company?.commission?.toString() ?? "", ownerName: "", ownerEmail: "" });
  const [silence, setSilence] = useState(company?.silence ?? false);
  const [own, setOwn] = useState(company?.projects ?? []);
  const field = (k: keyof typeof v, label: string, extra: object = {}) => <label className="block text-sm font-medium">{label}<input name={k} required value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={`${input} mt-1`} {...extra} /></label>;
  return (
    <form action={act} onSubmit={keep(act)} className="space-y-4">
      <input type="hidden" name="id" value={company?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        {field("name", "Company name", { maxLength: 120 })}
        {field("agreement", "Agreement signed on", { type: "date", max: today })}
        {!company && field("ownerName", "Owner's name", { maxLength: 80 })}
        {!company && field("ownerEmail", "Owner's email", { type: "email" })}
        {field("hours", "Hours to accept or dispute", { inputMode: "numeric", pattern: "[0-9]+" })}
        {field("days", "Days our credit lasts", { inputMode: "numeric", pattern: "[0-9]+" })}
        {field("commission", "Commission, % of the price (optional)", { inputMode: "decimal", pattern: "[0-9]+([.][0-9]{1,2})?", required: false, placeholder: "2" })}
      </div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="silence" value="yes" checked={silence} onChange={(e) => setSilence(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />The signed agreement says no answer in time counts as accepted</label>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Properties</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {projects.map((p) => <label key={p.slug} className={`flex min-h-8 items-start gap-2 text-sm ${p.takenBy ? "text-charcoal/55" : ""}`}><input type="checkbox" name="projects" value={p.slug} disabled={!!p.takenBy} checked={own.includes(p.slug)} onChange={(e) => setOwn(e.target.checked ? [...own, p.slug] : own.filter((x) => x !== p.slug))} className="mt-0.5 size-4 accent-terracotta" /><span>{p.name}{p.takenBy && `, with ${p.takenBy}`}</span></label>)}
        </div>
      </fieldset>
      <Result s={s} done="Saved." />
      <button disabled={busy} className={company ? outline : primary}>{company ? "Save changes" : "Add builder"}</button>
    </form>
  );
}

export function CloseCompany({ id }: { id: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(closeCompanyAction, {});
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-2 underline">Close this builder</summary>
      <form action={act} className="mt-2 space-y-3">
        <input type="hidden" name="id" value={id} />
        <p>Nobody from this company can log in after this. Its past enquiries stay on record.</p>
        <Result s={s} done="Closed." />
        <button disabled={busy} className={outline}>Close login now</button>
      </form>
    </details>
  );
}

export function RulingForm({ no }: { no: number }) {
  const [s, act, busy] = useActionState<FormState, FormData>(rulingAction, {});
  const [winner, setWinner] = useState("");
  const [reason, setReason] = useState("");
  return (
    <form action={act} onSubmit={keep(act)} className="mt-4 space-y-3 border-t border-cement-light pt-4">
      <input type="hidden" name="no" value={no} />
      <fieldset className="space-y-2 text-sm">
        <legend className="mb-2 font-medium">Whose record is earlier?</legend>
        {[["propguroo", "PropGuroo. The enquiry stands and the number opens."], ["builder", "The builder. The enquiry closes."]].map(([v, l]) => <label key={v} className="flex items-start gap-3"><input type="radio" name="winner" value={v} required checked={winner === v} onChange={() => setWinner(v)} className="mt-0.5 size-4 accent-terracotta" />{l}</label>)}
      </fieldset>
      <label className="block text-sm font-medium">Reason, sent to the builder<input name="reason" required minLength={5} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={`${input} mt-1`} /></label>
      <Result s={s} done="Decided." />
      <button disabled={busy} className={primary}>Save decision</button>
    </form>
  );
}
