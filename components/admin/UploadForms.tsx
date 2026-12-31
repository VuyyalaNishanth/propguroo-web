"use client";

import { useActionState } from "react";
import { addLeadAction, uploadAction, type UploadState } from "@/app/admin/actions";
import { SOURCES } from "@/lib/crm";
import { card, input, primary } from "./ui";

function Result({ s }: { s: UploadState }) {
  if (s.error) return <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>;
  if (!s.result) return null;
  const { added, repeats, problems } = s.result;
  return (
    <div role="status" className="rounded-xl bg-sage-soft p-4 text-sm">
      <p className="font-semibold">{added} added, {repeats} already in the list{problems.length ? `, ${problems.length} not added` : ""}.</p>
      {!!problems.length && <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">{problems.map((p) => <li key={p.row}>Row {p.row}: {p.reason}</li>)}</ul>}
    </div>
  );
}

export default function UploadForms({ projects }: { projects: string[] }) {
  const [one, addOne, busyOne] = useActionState<UploadState, FormData>(addLeadAction, {});
  const [many, addMany, busyMany] = useActionState<UploadState, FormData>(uploadAction, {});
  const label = "block text-sm font-medium";
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <form action={addOne} className={`${card} space-y-4`}>
        <h2 className="font-serif text-xl">One lead</h2>
        <label className={label}>Buyer name<input name="name" required minLength={2} maxLength={80} className={`${input} mt-1`} /></label>
        <label className={label}>Mobile number<input name="phone" required inputMode="tel" maxLength={20} className={`${input} mt-1`} /></label>
        <label className={label}>Property<select name="project" className={`${input} mt-1`}><option value="">Not decided yet</option>{projects.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className={label}>Came from<select name="source" required defaultValue="" className={`${input} mt-1`}><option value="" disabled>Choose</option>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className={label}>Note<input name="note" maxLength={1000} className={`${input} mt-1`} /></label>
        <label className="flex gap-3 text-sm"><input type="checkbox" name="consent" value="yes" required className="size-5 accent-terracotta" />The buyer agreed to be contacted by PropGuroo</label>
        <Result s={one} />
        <button disabled={busyOne} className={primary}>{busyOne ? "Adding…" : "Add lead"}</button>
      </form>
      <form action={addMany} className={`${card} space-y-4`}>
        <h2 className="font-serif text-xl">Many leads, from Excel or CSV</h2>
        <p className="text-sm text-charcoal/75">The first row needs these headings: <b>name</b>, <b>phone</b> and <b>consent</b>. You can also add <b>project</b>, <b>source</b> and <b>note</b>. Only rows with “yes” under consent are added.</p>
        <label className={label}>File, up to 2,000 leads<input type="file" name="file" required accept=".xlsx,.csv" className="mt-2 block w-full text-sm file:mr-3 file:h-11 file:rounded-xl file:border-0 file:bg-cement-light file:px-4 file:font-semibold" /></label>
        <Result s={many} />
        <button disabled={busyMany} className={primary}>{busyMany ? "Uploading…" : "Upload leads"}</button>
      </form>
    </div>
  );
}
