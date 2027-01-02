"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { reportAction } from "@/app/builder/actions";
import { keep } from "@/components/admin/keep";
import { card, input, outline, primary } from "@/components/admin/ui";
import { coins } from "@/lib/coins";
import { MAX_DOC_MB } from "@/lib/listing";
import { PAPERS, type Paper } from "@/lib/report";
import { Pick, useUpload } from "./upload";

type Files = Record<string, { id: string; name: string } | undefined>;

/** `id` belongs to one filled-in form: sending it twice makes and charges one report. */
export function OrderReport({ id, choices, price }: { id: string; choices: { slug: string; name: string; papers: Paper[] }[]; price: { cost: number; balance: number } }) {
  const [s, act, busy] = useActionState<FormState, FormData>(reportAction, {});
  const [slug, setSlug] = useState("");
  const [phone, setPhone] = useState("");
  const [files, setFiles] = useState<Files>({});
  // The page gets a new id while it refreshes itself. This form keeps its own until it is sent.
  const [own, setOwn] = useState(id);
  const next = useRef(id);
  next.current = id;
  useEffect(() => {
    if (!s.saved) return;
    setSlug("");
    setFiles({});
    setOwn(next.current);
  }, [s]);
  const pick = (v: string) => {
    setSlug(v);
    setFiles(Object.fromEntries((choices.find((c) => c.slug === v)?.papers ?? []).map((p) => [p.kind, p])));
  };
  const missing = PAPERS.some((p) => p.needed && !files[p.kind]);
  const poor = price.balance < price.cost;
  if (!choices.length) return <p className={`${card} text-sm text-charcoal/70`}>Add a property with its area first. Then you can order a report for it.</p>;
  return (
    <form action={act} onSubmit={keep(act)} className={`${card} space-y-4`}>
      <h2 className="font-serif text-xl">Order a report</h2>
      <input type="hidden" name="id" value={own} />
      <label className="block text-sm font-medium">Property<select name="slug" required value={slug} onChange={(e) => pick(e.target.value)} className={`${input} mt-1`}><option value="" disabled>Choose</option>{choices.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      {slug && (
        <div>
          <p className="text-sm font-medium">Papers</p>
          <p className="text-sm text-charcoal/65">PDF, JPG or PNG, up to {MAX_DOC_MB} MB each. Only PropGuroo sees them, and Claude reads them for the first draft.</p>
          <ul className="mt-2 divide-y divide-cement-light">
            {PAPERS.map((p) => <PaperRow key={`${slug}${p.kind}`} slug={slug} kind={p.kind} needed={p.needed} file={files[p.kind]} onFile={(f) => setFiles((x) => ({ ...x, [p.kind]: f }))} />)}
          </ul>
        </div>
      )}
      <label className="block text-sm font-medium">WhatsApp number for the report<input name="phone" required inputMode="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} className={`${input} mt-1`} /></label>
      {price.cost > 0 && <p className={`text-sm ${poor ? "text-terracotta-dark" : ""}`}>One report costs {coins(price.cost)}. Your company has {coins(price.balance)}.{poor ? " Please ask PropGuroo for more coins." : " They come back if we cannot make it."}</p>}
      <p className="text-sm text-charcoal/65">The report says good or not good, for the past and the future, with graphs and location facts. It never shows a price.</p>
      {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
      {s.saved && !slug && <p role="status" className="text-sm text-[#46593b]">Ordered. We will send the report to your WhatsApp after our team has checked it.</p>}
      <button disabled={busy || poor || !slug || missing} className={primary}>{busy ? "Sending…" : price.cost ? `Order for ${coins(price.cost)}` : "Order"}</button>
    </form>
  );
}

function PaperRow({ slug, kind, needed, file, onFile }: { slug: string; kind: string; needed: boolean; file?: { id: string; name: string }; onFile: (f: { id: string; name: string }) => void }) {
  const { upload, progress, problems } = useUpload(slug);
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-sm">
          <p className="font-medium">{kind}{!needed && <span className="font-normal text-charcoal/65"> (optional)</span>}</p>
          {file ? <a href={`/builder/documents/${file.id}`} className="text-charcoal/70 underline [overflow-wrap:anywhere]">{file.name}</a> : <p className="text-charcoal/65">Not added yet</p>}
        </div>
        <Pick label={progress ?? (file ? "Change" : "Add")} name={`${file ? "Change" : "Add"} ${kind}`} disabled={!!progress} accept="application/pdf,image/jpeg,image/png" className={`${outline} shrink-0`} onFiles={(f) => upload(f, "paper", onFile)} />
      </div>
      {file && <input type="hidden" name={`paper.${kind}`} value={file.id} />}
      {problems}
    </li>
  );
}
