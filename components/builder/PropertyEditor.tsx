"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { saveDraftAction, submitAction, unitSheetAction } from "@/app/builder/actions";
import { card, input, outline, primary } from "@/components/admin/ui";
import { formatPrice } from "@/lib/data";
import { AMENITIES, DOCS, FACINGS, KINDS, MAX_DOC_MB, MAX_UNITS, STATUSES, STEPS, describe, emptyUnit, num, photoSrc, problems, stepOf, type Draft, type DraftUnit } from "@/lib/listing";
import { LINKS, MAX_PHOTOS, MAX_PHOTO_MB, embedUrl, type LinkKind } from "@/lib/media";
import { Cost, Discard } from "./PropertyForms";

interface Start {
  slug: string;
  state: string;
  rev: number;
  draft: Draft;
  notes: Record<string, string>;
  liveUnits: string[];
  isLive: boolean;
}
const small = "min-h-11 px-2 text-sm underline disabled:opacity-40 disabled:no-underline";

/**
 * Saves by itself a moment after the last change, one save at a time. `flush` waits until everything is saved.
 * After a failed save it tries again with the next change or when asked to.
 */
function useAutosave(slug: string, first: Draft, firstRev: number) {
  const [draft, setDraft] = useState(first);
  const [status, setStatus] = useState<"saved" | "saving" | "waiting">("saved");
  const [error, setError] = useState<string>();
  const latest = useRef(first);
  const saved = useRef(first);
  const rev = useRef(firstRev);
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    // Without this, a run that has nothing to do would end before it is remembered, and block every later save.
    if (!running.current && saved.current === latest.current) return Promise.resolve(true);
    running.current ??= (async () => {
      try {
        while (saved.current !== latest.current) {
          setStatus("saving");
          const sending = latest.current;
          const r = await saveDraftAction(slug, rev.current, sending);
          if ("error" in r) {
            setError(r.error);
            setStatus("waiting");
            return false;
          }
          rev.current = r.rev;
          saved.current = sending;
        }
        setError(undefined);
        setStatus("saved");
        return true;
      } catch {
        setError("Your last changes are not saved yet. Check the internet connection.");
        setStatus("waiting");
        return false;
      } finally {
        running.current = null;
      }
    })();
    return running.current;
  }, [slug]);

  const change = useCallback((fn: (d: Draft) => Draft) => {
    latest.current = fn(latest.current);
    setDraft(latest.current);
    setStatus((s) => (s === "saving" ? s : "waiting"));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 900);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => saved.current !== latest.current && e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      // Leaving through a link inside the portal: save what is left.
      if (saved.current !== latest.current) void flush();
    };
  }, [flush]);
  return { draft, change, flush, status, error, rev };
}

export default function PropertyEditor({ start, areas, today, price }: { start: Start; areas: string[]; today: string; price: { cost: number; balance: number } }) {
  const router = useRouter();
  const { draft: d, change, flush, status, error, rev } = useAutosave(start.slug, start.draft, start.rev);
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string>();
  const bad = problems(d);
  const set = (p: Partial<Draft>) => change((x) => ({ ...x, ...p }));

  /** A reason from PropGuroo, or what is missing once the builder tried to send. */
  const Say = ({ k }: { k: string }) => (
    <>
      {start.notes[k] && <span className="mt-1 block rounded-lg bg-terracotta/10 px-3 py-2 text-sm text-terracotta-dark [overflow-wrap:anywhere]">PropGuroo: {start.notes[k]}</span>}
      {tried && bad[k] && <span role="alert" className="mt-1 block text-sm text-terracotta-dark">{bad[k]}</span>}
    </>
  );
  const text = (k: "name" | "possession" | "rera" | "land" | "total" | "approval" | "dealEnds", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">{label}<input value={d[k]} onChange={(e) => set({ [k]: e.target.value })} className={`${input} mt-1`} {...extra} />{Say({ k })}</label>
  );

  async function go(n: number) {
    setStep(n);
    window.scrollTo({ top: 0 });
    await flush();
  }
  async function send() {
    setTried(true);
    setSendError(undefined);
    if (Object.keys(bad).length) return;
    setSending(true);
    try {
      if (!(await flush())) return;
      const r = await submitAction(start.slug, rev.current);
      if (r.error) setSendError(r.error);
      else router.refresh();
    } catch {
      setSendError("This could not be sent. Check the internet connection.");
    } finally {
      setSending(false);
    }
  }
  const count = (n: number) => [...Object.keys(start.notes), ...(tried ? Object.keys(bad) : [])].filter((k, i, a) => a.indexOf(k) === i && stepOf(k) === n).length;
  const labels = new Map(describe(d).map((x) => [x.key, x.label]));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-[28px] leading-tight [overflow-wrap:anywhere]">{d.name || "New property"}</h1>
          <p role="status" className={`mt-1 text-sm ${error ? "text-terracotta-dark" : "text-charcoal/65"}`}>{error ?? (status === "saved" ? "All changes saved" : "Saving…")}{error && <button type="button" onClick={flush} className="ml-2 min-h-11 underline">Try again</button>}</p>
        </div>
        <button type="button" onClick={async () => (await flush()) && router.push(`/builder/preview/${start.slug}`)} className={outline}>Preview as a buyer</button>
      </div>
      {start.state === "returned" && <p className="mb-5 rounded-xl bg-terracotta/10 px-4 py-3 text-sm text-terracotta-dark">PropGuroo sent this back. The reasons are beside the fields. Fix them and send it again.</p>}
      {start.isLive && start.state !== "returned" && <p className="mb-5 rounded-xl bg-sand-soft px-4 py-3 text-sm">Buyers see your changes only after PropGuroo approves them. Until then the website stays as it is.</p>}

      <nav aria-label="Steps" className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
        {STEPS.map((s, i) => (
          <button key={s} type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${i === step ? "bg-navy text-limewash" : "bg-white"}`}>
            {i + 1}. {s}{count(i) > 0 && <span className="rounded-full bg-terracotta-dark px-2 text-xs text-white">{count(i)}<span className="sr-only"> to fix</span></span>}
          </button>
        ))}
      </nav>

      {step === 0 && (
        <section className={`${card} space-y-5`}>
          <div className="grid items-start gap-5 sm:grid-cols-2">
            {text("name", "Project name", { maxLength: 80 })}
            <AreaField areas={areas} value={d.area} onChange={(area) => set({ area })}>{Say({ k: "area" })}</AreaField>
            {text("rera", "RERA number", { maxLength: 80, autoComplete: "off" })}
            <label className="block text-sm font-medium">Status<select value={d.status} onChange={(e) => set({ status: e.target.value })} className={`${input} mt-1`}><option value="">Choose</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>{Say({ k: "status" })}</label>
            {text("possession", "Possession", { maxLength: 40, placeholder: "Ready now, or Dec 2028" })}
            {text("land", "Land, in acres", { inputMode: "decimal", maxLength: 12 })}
            {text("total", "Units in the whole project", { inputMode: "numeric", maxLength: 8 })}
            {(d.approval || d.units.some((u) => u.kind === "plot")) && text("approval", "Layout approval, for plots", { maxLength: 80, placeholder: "BDA approved" })}
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={d.highRise} onChange={(e) => set({ highRise: e.target.checked })} className="size-4 accent-terracotta" />This is a high-rise tower</label>
          <label className="block text-sm font-medium">Description<textarea value={d.summary} onChange={(e) => set({ summary: e.target.value })} rows={4} maxLength={600} className={`${input} mt-1 !h-auto py-2`} />{Say({ k: "summary" })}</label>
          <Amenities value={d.amenities} onChange={(amenities) => set({ amenities })}>{Say({ k: "amenities" })}</Amenities>
          <fieldset>
            <legend className="text-sm font-medium">Nearby places, optional</legend>
            <div className="mt-2 space-y-2">
              {d.distances.map((x, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input aria-label={`Place ${i + 1}`} placeholder="Nearest metro" maxLength={50} value={x.label} onChange={(e) => set({ distances: d.distances.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) })} className={input} />
                  <input aria-label={`Distance ${i + 1} in km`} inputMode="decimal" maxLength={8} value={x.value} onChange={(e) => set({ distances: d.distances.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)) })} className={`${input} !w-20`} />
                  <span className="text-sm">km</span>
                  <button type="button" aria-label={`Remove place ${i + 1}`} onClick={() => set({ distances: d.distances.filter((_, j) => j !== i) })} className={small}>Remove</button>
                </div>
              ))}
              {d.distances.length < 6 && <button type="button" onClick={() => set({ distances: [...d.distances, { label: "", value: "" }] })} className={small}>Add a place</button>}
            </div>
            {Say({ k: "distances" })}
          </fieldset>
          {start.notes.highRise && Say({ k: "highRise" })}
        </section>
      )}

      {step === 1 && <Units d={d} slug={start.slug} live={start.liveUnits} change={change} say={(k) => Say({ k })} dealEnds={text("dealEnds", "Last day of the PropGuroo price", { type: "date", min: today })} />}
      {step === 2 && <Media d={d} slug={start.slug} change={change} say={(k) => Say({ k })} />}
      {step === 3 && <Documents d={d} slug={start.slug} change={change}>{Say({ k: "docs" })}</Documents>}
      {step === 4 && (
        <section className={`${card} space-y-4`}>
          <h2 className="font-serif text-xl">Send to PropGuroo</h2>
          <p className="text-sm">We check the RERA number, prices, documents and photos. The property is locked until we answer.</p>
          <Cost {...price} />
          {tried && Object.keys(bad).length > 0 && (
            <div role="alert">
              <p className="text-sm font-semibold text-terracotta-dark">Please complete these first:</p>
              <ul className="mt-2 divide-y divide-cement-light">
                {Object.entries(bad).map(([k, say]) => <li key={k}><button type="button" onClick={() => go(stepOf(k))} className="min-h-11 w-full py-2 text-left text-sm hover:text-terracotta-dark"><b>{STEPS[stepOf(k)]}{k.startsWith("units.") && `, ${labels.get(k)}`}:</b> {say}</button></li>)}
              </ul>
            </div>
          )}
          {sendError && <p role="alert" className="text-sm text-terracotta-dark">{sendError}</p>}
          <button type="button" disabled={sending} onClick={send} className={primary}>{sending ? "Sending…" : "Send for review"}</button>
          <Discard slug={start.slug} isLive={start.isLive} />
        </section>
      )}

      <div className="mt-5 flex justify-between gap-3">
        {step > 0 ? <button type="button" onClick={() => go(step - 1)} className={outline}>Back</button> : <span />}
        {step < 4 && <button type="button" onClick={() => go(step + 1)} className={primary}>Next: {STEPS[step + 1]}</button>}
      </div>
    </>
  );
}

function AreaField({ areas, value, onChange, children }: { areas: string[]; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const [other, setOther] = useState(!!value && !areas.includes(value));
  return (
    <div>
      <label className="block text-sm font-medium">Area in Bangalore<select value={other ? "other" : value} onChange={(e) => { const o = e.target.value === "other"; setOther(o); onChange(o ? "" : e.target.value); }} className={`${input} mt-1`}><option value="">Choose</option>{areas.map((a) => <option key={a}>{a}</option>)}<option value="other">Another area</option></select></label>
      {other && <input aria-label="Name of the area" placeholder="Name of the area" maxLength={60} value={value} onChange={(e) => onChange(e.target.value)} className={`${input} mt-2`} />}
      {children}
    </div>
  );
}

function Amenities({ value, onChange, children }: { value: string[]; onChange: (v: string[]) => void; children: ReactNode }) {
  const [own, setOwn] = useState("");
  const add = () => {
    const v = own.trim();
    if (v && !value.some((a) => a.toLowerCase() === v.toLowerCase())) onChange([...value, v]);
    setOwn("");
  };
  return (
    <fieldset>
      <legend className="text-sm font-medium">Amenities</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...new Set([...AMENITIES, ...value])].map((a) => {
          const on = value.includes(a);
          return <button key={a} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== a) : [...value, a])} className={`min-h-11 rounded-full px-4 text-sm ${on ? "bg-navy font-semibold text-limewash" : "bg-limewash"}`}>{a}</button>;
        })}
      </div>
      <div className="mt-3 flex max-w-sm gap-2"><input aria-label="Another amenity" placeholder="Another amenity" maxLength={40} value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} className={input} /><button type="button" onClick={add} disabled={!own.trim()} className={outline}>Add</button></div>
      {children}
    </fieldset>
  );
}

/** Uploads files one by one and gives back what was stored. */
function useUpload(slug: string) {
  const [progress, setProgress] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  async function upload(files: File[], kind: "photo" | "plan" | "document", done: (f: { id: string; name: string }) => void) {
    const bad: string[] = [];
    const max = kind === "document" ? MAX_DOC_MB : MAX_PHOTO_MB;
    setErrors([]);
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      if (file.size > max * 1024 * 1024) {
        bad.push(`${file.name}: larger than ${max} MB.`);
        continue;
      }
      const body = new FormData();
      body.set("slug", slug);
      body.set("kind", kind);
      body.set("file", file);
      try {
        const r = await fetch("/builder/upload", { method: "POST", body });
        const x = (await r.json().catch(() => ({}))) as { id?: string; name?: string; error?: string };
        if (r.ok && x.id) done({ id: x.id, name: x.name ?? "" });
        else bad.push(`${file.name}: ${x.error ?? "could not be uploaded"}.`);
      } catch {
        bad.push(`${file.name}: could not be uploaded. Check the internet connection.`);
      }
    }
    setProgress(undefined);
    setErrors(bad);
  }
  const problems = errors.length ? <ul role="alert" className="mt-2 space-y-1 text-sm text-terracotta-dark [overflow-wrap:anywhere]">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul> : null;
  return { upload, progress, problems };
}
function Pick({ label, accept, multiple, disabled, className = outline, onFiles }: { label: string; accept: string; multiple?: boolean; disabled?: boolean; className?: string; onFiles: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => ref.current?.click()} className={className}>{label}</button>
      <input ref={ref} type="file" accept={accept} multiple={multiple} aria-label={label} className="hidden" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) onFiles(f); }} />
    </>
  );
}
const PICTURES = "image/jpeg,image/png,image/webp";
type Change = (fn: (d: Draft) => Draft) => void;

function Units({ d, slug, live, change, say, dealEnds }: { d: Draft; slug: string; live: string[]; change: Change; say: (k: string) => ReactNode; dealEnds: ReactNode }) {
  const [sheet, setSheet] = useState<{ error?: string; done?: string; problems?: string[] }>({});
  const [reading, setReading] = useState(false);
  const edit = (id: string, p: Partial<DraftUnit>) => change((x) => ({ ...x, units: x.units.map((u) => (u.id === id ? { ...u, ...p } : u)) }));
  async function read(file: File) {
    setReading(true);
    const f = new FormData();
    f.set("file", file);
    const r = await unitSheetAction(f).catch(() => ({ error: "The sheet could not be sent. Check the internet connection." }));
    setReading(false);
    if ("error" in r) return setSheet({ error: r.error });
    const room = MAX_UNITS - d.units.length;
    change((x) => ({ ...x, units: [...x.units, ...r.units.slice(0, room)] }));
    setSheet({ done: `${Math.min(room, r.units.length)} unit types added from the sheet.`, problems: r.problems });
  }
  return (
    <section className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div><h2 className="font-serif text-xl">Unit types and prices</h2><p className="mt-1 text-sm text-charcoal/70">Prices are in lakh: 166 means ₹1.66 Cr. One entry for each type, not for each home.</p></div>
        <div className="flex flex-wrap gap-2">
          <Pick label={reading ? "Reading…" : "Upload Excel"} disabled={reading} accept=".xlsx,.csv" onFiles={([f]) => read(f)} />
          <a href="/builder/units-template" className={outline}>Sample sheet</a>
        </div>
        {sheet.error && <p role="alert" className="basis-full text-sm text-terracotta-dark">{sheet.error}</p>}
        {sheet.done && <p role="status" className="basis-full text-sm text-[#46593b]">{sheet.done}</p>}
        {!!sheet.problems?.length && <ul role="alert" className="basis-full space-y-1 text-sm text-terracotta-dark">{sheet.problems.map((p) => <li key={p}>{p}</li>)}</ul>}
        {say("units")}
      </div>
      {d.units.map((u, i) => <UnitCard key={u.id} u={u} n={i + 1} slug={slug} live={live.includes(u.id)} edit={(p) => edit(u.id, p)} remove={() => change((x) => ({ ...x, units: x.units.filter((y) => y.id !== u.id) }))}>{say(`units.${u.id}`)}</UnitCard>)}
      {d.units.some((u) => u.deal.trim()) && <div className={`${card} max-w-md`}>{dealEnds}</div>}
      {d.units.length < MAX_UNITS && <button type="button" onClick={() => change((x) => ({ ...x, units: [...x.units, { ...emptyUnit(`new-${Math.random().toString(36).slice(2, 10)}`), kind: x.units.at(-1)?.kind ?? "flat" }] }))} className={outline}>Add a unit type</button>}
    </section>
  );
}

function UnitCard({ u, n, slug, live, edit, remove, children }: { u: DraftUnit; n: number; slug: string; live: boolean; edit: (p: Partial<DraftUnit>) => void; remove: () => void; children: ReactNode }) {
  const { upload, progress, problems } = useUpload(slug);
  const words = (s: string) => (num(s) > 0 ? <span className="mt-1 block text-xs text-charcoal/65">{formatPrice(num(s))}</span> : null);
  const f = (k: "label" | "bhk" | "sqft" | "floors" | "price" | "deal" | "left", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="block text-sm font-medium">{label}<input value={u[k]} onChange={(e) => edit({ [k]: e.target.value })} className={`${input} mt-1`} {...extra} />{(k === "price" || k === "deal") && words(u[k])}</label>;
  return (
    <fieldset className={card}>
      <legend className="sr-only">Unit type {n}</legend>
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {f("label", "Name", { maxLength: 50, placeholder: "3 BHK, east" })}
        <label className="block text-sm font-medium">Type<select value={u.kind} onChange={(e) => edit({ kind: e.target.value, ...(e.target.value === "plot" && { bhk: "" }) })} className={`${input} mt-1`}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {u.kind !== "plot" && f("bhk", "BHK", { inputMode: "numeric", maxLength: 2 })}
        {f("sqft", u.kind === "plot" ? "Plot size, sq ft" : "Size, sq ft", { inputMode: "numeric", maxLength: 10 })}
        <label className="block text-sm font-medium">Facing<select value={u.facing} onChange={(e) => edit({ facing: e.target.value })} className={`${input} mt-1`}><option value="">Not given</option>{FACINGS.map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></label>
        {u.kind === "flat" && f("floors", "Floors, optional", { maxLength: 20, placeholder: "3 to 9" })}
        {f("price", "Your price, lakh", { inputMode: "decimal", maxLength: 12 })}
        {f("deal", "PropGuroo price, if lower", { inputMode: "decimal", maxLength: 12 })}
        {live ? <div className="text-sm"><p className="font-medium">Units left</p><p className="mt-3">{u.left}, changed on the Properties page</p></div> : f("left", "Units left", { inputMode: "numeric", maxLength: 7 })}
      </div>
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {u.plan && <a href={photoSrc(u.plan)} target="_blank" rel="noreferrer" className="relative block h-16 w-20 overflow-hidden rounded-lg bg-limewash"><Image src={photoSrc(u.plan)} alt={`Floor plan, ${u.label}`} fill sizes="80px" className="object-contain" /></a>}
        <Pick label={progress ?? (u.plan ? "Change floor plan" : "Add floor plan")} disabled={!!progress} accept={PICTURES} onFiles={(x) => upload(x, "plan", (r) => edit({ plan: r.id }))} />
        {u.plan && <button type="button" onClick={() => edit({ plan: "" })} className={small}>Remove plan</button>}
        <button type="button" onClick={remove} className={`${small} ml-auto`}>Remove {u.label || "this unit"}</button>
      </div>
      {problems}
    </fieldset>
  );
}

function Media({ d, slug, change, say }: { d: Draft; slug: string; change: Change; say: (k: string) => ReactNode }) {
  const { upload, progress, problems } = useUpload(slug);
  const move = (from: number, to: number) => change((x) => { const p = [...x.photos]; p.splice(to, 0, ...p.splice(from, 1)); return { ...x, photos: p }; });
  return (
    <div className="space-y-5">
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-serif text-xl">Photos</h2><p className="mt-1 text-sm text-charcoal/70">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB each and {MAX_PHOTOS} in all. The first photo is the cover.</p></div>
          <Pick label={progress ?? "Add photos"} disabled={!!progress || d.photos.length >= MAX_PHOTOS} multiple accept={PICTURES} className={primary} onFiles={(f) => upload(f.slice(0, MAX_PHOTOS - d.photos.length), "photo", (r) => change((x) => ({ ...x, photos: [...x.photos, r.id] })))} />
        </div>
        {problems}
        {say("photos")}
        {d.photos.length > 0 && (
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {d.photos.map((id, i) => (
              <li key={id} className="overflow-hidden rounded-xl border border-cement-light">
                <div className="relative aspect-[4/3] bg-cement-light"><Image src={photoSrc(id)} alt={`Photo ${i + 1}`} fill sizes="400px" className="object-cover" />{i === 0 && <span className="absolute left-2 top-2 rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-limewash">Cover</span>}</div>
                <div className="flex flex-wrap items-center px-2">
                  {i > 0 && <button type="button" onClick={() => move(i, 0)} className={small}>Make cover</button>}
                  <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`} className={small}>Earlier</button>
                  <button type="button" disabled={i === d.photos.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move photo ${i + 1} later`} className={small}>Later</button>
                  <button type="button" onClick={() => change((x) => ({ ...x, photos: x.photos.filter((p) => p !== id) }))} aria-label={`Remove photo ${i + 1}`} className={`${small} ml-auto`}>Remove</button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className={card}>
        <h2 className="font-serif text-xl">Video and 360 tour, optional</h2>
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-3">
          {(Object.keys(LINKS) as LinkKind[]).map((k) => {
            const ok = embedUrl(k, d[k].trim());
            return (
              <div key={k}>
                <label className="block text-sm font-medium">{LINKS[k].label}<input inputMode="url" autoComplete="off" maxLength={500} placeholder={LINKS[k].hint} value={d[k]} onChange={(e) => change((x) => ({ ...x, [k]: e.target.value }))} className={`${input} mt-1`} /></label>
                {say(k)}
                {ok && <iframe key={ok} src={ok} title={`${LINKS[k].label} preview`} loading="lazy" allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="mt-3 aspect-video w-full rounded-xl bg-charcoal" />}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Documents({ d, slug, change, children }: { d: Draft; slug: string; change: Change; children: ReactNode }) {
  const { upload, progress, problems } = useUpload(slug);
  const [kind, setKind] = useState(DOCS[0]);
  return (
    <section className={`${card} space-y-4`}>
      <div><h2 className="font-serif text-xl">Documents</h2><p className="mt-1 text-sm text-charcoal/70">Only PropGuroo sees these, not buyers. The RERA certificate is needed. PropGuroo also checks your prices against the price sheet, so add that too.</p></div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm font-medium">What is it?<select value={kind} onChange={(e) => setKind(e.target.value)} className={`${input} mt-1`}>{DOCS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <Pick label={progress ?? "Choose file"} disabled={!!progress || d.docs.length >= 20} accept="application/pdf,image/jpeg,image/png" className={primary} onFiles={(f) => upload(f, "document", (r) => change((x) => ({ ...x, docs: [...x.docs, { ...r, kind }] })))} />
        <span className="pb-3 text-sm text-charcoal/65">PDF, JPG or PNG, up to {MAX_DOC_MB} MB</span>
      </div>
      {problems}
      {children}
      <ul className="divide-y divide-cement-light">
        {d.docs.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-3"><span className="min-w-0 py-2 text-sm [overflow-wrap:anywhere]"><b>{x.kind}</b>, <a href={`/builder/documents/${x.id}`} className="underline">{x.name}</a></span><button type="button" aria-label={`Remove ${x.name}`} onClick={() => change((y) => ({ ...y, docs: y.docs.filter((z) => z.id !== x.id) }))} className={small}>Remove</button></li>)}
      </ul>
    </section>
  );
}
