"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { approveReportAction, reportStepAction, saveReportAction, type FormState } from "@/app/admin/actions";
import { MAX, cleanReport, reportProblems, type Fact, type Graph, type Growth, type Hints, type Report, type Source } from "@/lib/report";
import { keep } from "./keep";
import { card, input, outline, primary } from "./ui";

const small = "min-h-11 px-2 text-sm underline";
const area = `${input} mt-1 !h-auto min-h-28 py-2`;
const Problem = ({ children }: { children?: string }) => (children ? <p role="alert" className="text-sm text-terracotta-dark">{children}</p> : null);

export function Step({ id, step, label, main }: { id: string; step: "again" | "reopen" | "sent"; label: string; main?: boolean }) {
  const [s, act, busy] = useActionState<FormState, FormData>(reportStepAction, {});
  return (
    <form action={act}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="do" value={step} />
      <button disabled={busy} className={main ? primary : outline}>{label}</button>
      <Problem>{s.error}</Problem>
    </form>
  );
}

export function FailReport({ id }: { id: string }) {
  const [s, act, busy] = useActionState<FormState, FormData>(reportStepAction, {});
  const [reason, setReason] = useState("");
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-1 underline">This report cannot be made</summary>
      <form action={act} onSubmit={keep(act)} className="mt-2 space-y-3">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="do" value="fail" />
        <p>The builder gets the coins back and sees your reason. This cannot be undone.</p>
        <label className="block font-medium">Reason<input name="reason" required minLength={5} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={`${input} mt-1`} /></label>
        <Problem>{s.error}</Problem>
        <button disabled={busy} className={outline}>Close it and return the coins</button>
      </form>
    </details>
  );
}

export function ReportEditor({ id, rev, start, hints, problem }: { id: string; rev: number; start: Report; hints: Hints | null; problem: string | null }) {
  const router = useRouter();
  const [r, setR] = useState(start);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<"save" | "approve">();
  const [error, setError] = useState<string>();
  const [tried, setTried] = useState(false);
  const dirty = JSON.stringify(r) !== JSON.stringify(start);
  const unsaved = useRef(dirty);
  unsaved.current = dirty;
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => unsaved.current && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const set = (p: Partial<Report>) => setR((x) => ({ ...x, ...p }));
  const bad = reportProblems(cleanReport(r));

  async function go(what: "save" | "approve") {
    setError(undefined);
    if (what === "approve") {
      setTried(true);
      if (bad.length || !checked) return;
    }
    setBusy(what);
    try {
      let now = rev;
      if (dirty) {
        const s = await saveReportAction(id, rev, r);
        if ("error" in s) return setError(s.error);
        now = s.rev;
      }
      if (what === "approve") {
        const a = await approveReportAction(id, now, checked);
        if (a.error) setError(a.error);
      }
      unsaved.current = false;
      router.refresh();
    } catch {
      setError("This could not be saved. Check the internet connection.");
    } finally {
      setBusy(undefined);
    }
  }

  const growth = (k: "past" | "future", title: string, hint: string) => {
    const g: Growth = r[k];
    const said = hints?.[k];
    return (
      <section className={`${card} space-y-3`}>
        <h2 className="font-serif text-xl">{title}</h2>
        <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <legend className="sr-only">{title}: your decision</legend>
          {([[true, "Good"], [false, "Not good"]] as const).map(([v, l]) => <label key={l} className="flex min-h-9 items-center gap-2 font-medium"><input type="radio" name={`${k}-good`} checked={g.good === v} onChange={() => set({ [k]: { ...g, good: v } })} className="size-4 accent-terracotta" />{l}</label>)}
          {typeof said === "boolean" && <span className="text-charcoal/65">Claude suggests: {said ? "good" : "not good"}</span>}
        </fieldset>
        <label className="block text-sm font-medium">Why<textarea value={g.text} maxLength={1500} onChange={(e) => set({ [k]: { ...g, text: e.target.value } })} className={area} /></label>
        <p className="text-sm text-charcoal/65">{hint}</p>
      </section>
    );
  };
  const at = <T,>(xs: T[], i: number, p: Partial<T>) => xs.map((x, n) => (n === i ? { ...x, ...p } : x));
  const without = <T,>(xs: T[], i: number) => xs.filter((_, n) => n !== i);
  const source = (x: { source: string; url: string }, edit: (p: Partial<{ source: string; url: string }>) => void) => (
    <>
      <label className="block text-sm font-medium">Source<input value={x.source} maxLength={120} onChange={(e) => edit({ source: e.target.value })} className={`${input} mt-1`} /></label>
      <label className="block text-sm font-medium">Web address<input value={x.url} maxLength={500} inputMode="url" onChange={(e) => edit({ url: e.target.value })} className={`${input} mt-1`} /><Open url={x.url} /></label>
    </>
  );

  return (
    <div className="space-y-5">
      {problem && <section className={`${card} space-y-3`}><Problem>{problem}</Problem><Step id={id} step="again" label="Ask Claude again" /></section>}
      {!!hints?.notes.length && (
        <section className="rounded-2xl bg-sand-soft p-5 text-sm">
          <h2 className="font-serif text-xl">Claude asks you to check</h2>
          <p className="mt-1 text-charcoal/70">Only you see this. It is not in the PDF.</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 [overflow-wrap:anywhere]">{hints.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </section>
      )}
      {growth("past", "Past growth", "Say what happened around the property, without any price.")}
      {growth("future", "Future growth", "The PDF always adds that this part is an estimate.")}

      <section className={card}>
        <h2 className="font-serif text-xl">Location facts</h2>
        <ul className="divide-y divide-cement-light">
          {r.facts.map((f, i) => {
            const edit = (p: Partial<Fact>) => set({ facts: at(r.facts, i, p) });
            return (
              <li key={i} className="grid gap-3 py-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">Fact {i + 1}<input value={f.label} maxLength={60} onChange={(e) => edit({ label: e.target.value })} className={`${input} mt-1`} /></label>
                <label className="block text-sm font-medium">Value<input value={f.value} maxLength={160} onChange={(e) => edit({ value: e.target.value })} className={`${input} mt-1`} /></label>
                {source(f, edit)}
                <button type="button" aria-label={`Remove fact ${i + 1}`} onClick={() => set({ facts: without(r.facts, i) })} className={`${small} justify-self-start !px-0`}>Remove</button>
              </li>
            );
          })}
        </ul>
        {r.facts.length < MAX.facts && <button type="button" onClick={() => set({ facts: [...r.facts, { label: "", value: "", source: "", url: "" }] })} className={`${outline} mt-3`}>Add a fact</button>}
      </section>

      <section className={card}>
        <h2 className="font-serif text-xl">Graphs</h2>
        <p className="mt-1 text-sm text-charcoal/65">Years are drawn as a line, anything else as bars. Never graph a price.</p>
        <ul className="divide-y divide-cement-light">
          {r.graphs.map((g, i) => {
            const edit = (p: Partial<Graph>) => set({ graphs: at(r.graphs, i, p) });
            return (
              <li key={i} className="space-y-3 py-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-medium">Graph {i + 1}, title<input value={g.title} maxLength={90} onChange={(e) => edit({ title: e.target.value })} className={`${input} mt-1`} /></label>
                  <label className="block text-sm font-medium">Unit<input value={g.unit} maxLength={30} placeholder="such as % or km" onChange={(e) => edit({ unit: e.target.value })} className={`${input} mt-1`} /></label>
                  {source(g, edit)}
                </div>
                <ul className="space-y-2">
                  {g.points.map((p, n) => (
                    <li key={n} className="flex items-center gap-2">
                      <input aria-label={`Graph ${i + 1}, point ${n + 1}, name`} placeholder="Year or name" value={p.label} maxLength={20} onChange={(e) => edit({ points: at(g.points, n, { label: e.target.value }) })} className={input} />
                      <input aria-label={`Graph ${i + 1}, point ${n + 1}, number`} placeholder="Number" inputMode="decimal" value={p.value} maxLength={16} onChange={(e) => edit({ points: at(g.points, n, { value: e.target.value }) })} className={`${input} !w-32 shrink-0 text-right tabular`} />
                      <button type="button" aria-label={`Remove point ${n + 1} of graph ${i + 1}`} onClick={() => edit({ points: without(g.points, n) })} className={small}>Remove</button>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                  {g.points.length < MAX.points && <button type="button" onClick={() => edit({ points: [...g.points, { label: "", value: "" }] })} className={outline}>Add a point</button>}
                  <button type="button" aria-label={`Remove graph ${i + 1}`} onClick={() => set({ graphs: without(r.graphs, i) })} className={small}>Remove this graph</button>
                </div>
              </li>
            );
          })}
        </ul>
        {r.graphs.length < MAX.graphs && <button type="button" onClick={() => set({ graphs: [...r.graphs, { title: "", unit: "", source: "", url: "", points: [{ label: "", value: "" }, { label: "", value: "" }] }] })} className={`${outline} mt-3`}>Add a graph</button>}
      </section>

      <section className={card}>
        <h2 className="font-serif text-xl">Sources of the growth texts</h2>
        <ul className="divide-y divide-cement-light">
          {r.sources.map((x, i) => {
            const edit = (p: Partial<Source>) => set({ sources: at(r.sources, i, p) });
            return (
              <li key={i} className="grid gap-3 py-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">Source {i + 1}<input value={x.name} maxLength={120} onChange={(e) => edit({ name: e.target.value })} className={`${input} mt-1`} /></label>
                <label className="block text-sm font-medium">Web address<input value={x.url} maxLength={500} inputMode="url" onChange={(e) => edit({ url: e.target.value })} className={`${input} mt-1`} /><Open url={x.url} /></label>
                <button type="button" aria-label={`Remove source ${i + 1}`} onClick={() => set({ sources: without(r.sources, i) })} className={`${small} justify-self-start !px-0`}>Remove</button>
              </li>
            );
          })}
        </ul>
        {r.sources.length < MAX.sources && <button type="button" onClick={() => set({ sources: [...r.sources, { name: "", url: "" }] })} className={`${outline} mt-3`}>Add a source</button>}
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-serif text-xl">Approve</h2>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />I checked every fact, number and source against PropGuroo&apos;s own data.</label>
        {tried && (!!bad.length || !checked) && <ul role="alert" className="list-disc space-y-1 pl-5 text-sm text-terracotta-dark">{bad.map((b) => <li key={b}>{b}</li>)}{!checked && <li>Tick the box above when you have checked it.</li>}</ul>}
        <Problem>{error}</Problem>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!!busy} onClick={() => go("approve")} className={primary}>{busy === "approve" ? "Approving…" : "Approve the report"}</button>
          <button type="button" disabled={!!busy || !dirty} onClick={() => go("save")} className={outline}>{busy === "save" ? "Saving…" : dirty ? "Save for later" : "Saved"}</button>
        </div>
        {!problem && <details className="text-sm"><summary className="cursor-pointer py-1 underline">Ask Claude for a new draft</summary><p className="my-2">This throws away everything on this page.</p><Step id={id} step="again" label="Throw away and ask again" /></details>}
      </section>
    </div>
  );
}

const Open = ({ url }: { url: string }) => (/^https?:\/\//i.test(url) ? <a href={url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-normal underline">Open the source</a> : null);
