"use client";

import { useActionState, useEffect, useState } from "react";
import { removeKeyAction, saveKeyAction, type KeyState } from "@/app/admin/actions";
import { card, input, outline, primary } from "./ui";

interface Props {
  id: string;
  name: string;
  use: string;
  live: boolean;
  fields: { key: string; label: string; secret: boolean; optional: boolean; hint?: string }[];
  /** secrets arrive masked */
  shown: Record<string, string> | null;
  savedLine: string;
  onServer: boolean;
  /** Meta and Google leads: where the ad company sends them, and how it is going */
  leads?: { address: string; lines: string[]; alert?: string };
}

export default function AppCard({ id, name, use, live, fields, shown, savedLine, onServer, leads }: Props) {
  const [s, act, busy] = useActionState<KeyState, FormData>(saveKeyAction, {});
  const [r, remove, removing] = useActionState<KeyState, FormData>(removeKeyAction, {});
  const start = () => Object.fromEntries(fields.map((f) => [f.key, f.secret ? "" : shown?.[f.key] ?? ""]));
  const [open, setOpen] = useState<"edit" | "remove" | null>(null);
  const [v, setV] = useState<Record<string, string>>(start);
  const [note, setNote] = useState<string>();
  useEffect(() => {
    if (!s.done) return;
    setOpen(null);
    setNote(s.done);
  }, [s]);
  useEffect(() => {
    if (!r.done) return;
    setOpen(null);
    setNote(r.done);
  }, [r]);
  const show = (o: typeof open) => {
    setV(start());
    setNote(undefined);
    setOpen(o);
  };
  return (
    <li className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-xl">{name}</h2>
          <p className="text-sm text-charcoal/70">{use}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${shown || onServer ? "bg-sage-soft text-[#46593b]" : "bg-cement-light text-charcoal/70"}`}>{shown ? "Added" : onServer ? "Set on the server" : "Not added"}</span>
      </div>
      {shown && (
        <dl className="mt-3 grid gap-y-1 text-sm">
          {fields.filter((f) => shown[f.key]).map((f) => <div key={f.key} className="flex justify-between gap-3 border-b border-cement-light py-1.5"><dt className="text-charcoal/65">{f.label}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{shown[f.key]}</dd></div>)}
        </dl>
      )}
      {shown && <p className="mt-2 text-xs text-charcoal/65">{savedLine}{live ? "" : " PropGuroo does not use this key yet."}</p>}
      {leads && (
        <div className="mt-3 space-y-1 text-sm">
          <p><span className="text-charcoal/65">{id === "meta" ? "Callback URL" : "Webhook URL"}: </span><span className="select-all font-medium [overflow-wrap:anywhere]">{leads.address}</span></p>
          {leads.lines.map((l) => <p key={l} className="text-charcoal/70">{l}</p>)}
          {leads.alert && <p className="text-terracotta-dark">{leads.alert}</p>}
        </div>
      )}
      {note && <p role="status" className="mt-3 text-sm text-[#46593b]">{note}</p>}

      {open === "edit" ? (
        <form action={act} autoComplete="off" className="mt-4 space-y-4 border-t border-cement-light pt-4">
          <input type="hidden" name="app" value={id} />
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => {
              const kept = f.secret && shown?.[f.key];
              const hint = kept ? "Leave empty to keep the saved one" : f.hint;
              return (
                <label key={f.key} className="block text-sm font-medium">
                  {f.label}{f.optional && <span className="font-normal text-charcoal/65"> (optional)</span>}
                  <input name={f.key} type={f.secret ? "password" : "text"} autoComplete={f.secret ? "new-password" : "off"} spellCheck={false} autoCapitalize="none" required={!f.optional && !kept} maxLength={2000} value={v[f.key] ?? ""} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} className={`${input} mt-1`} />
                  {hint && <span className="mt-1 block text-xs font-normal text-charcoal/65">{hint}</span>}
                </label>
              );
            })}
          </div>
          {id === "email" && <p className="text-sm text-charcoal/70">A test email is sent to you first. The settings are saved only if it goes out.</p>}
          {s.error && <p role="alert" className="text-sm text-terracotta-dark">{s.error}</p>}
          <div className="flex flex-wrap gap-3">
            <button disabled={busy} className={primary}>{busy ? (id === "email" ? "Testing…" : "Saving…") : id === "email" ? "Test and save" : "Save"}</button>
            <button type="button" onClick={() => show(null)} className={outline}>Cancel</button>
          </div>
        </form>
      ) : open === "remove" ? (
        <form action={remove} className="mt-4 space-y-3 border-t border-cement-light pt-4">
          <input type="hidden" name="app" value={id} />
          <p className="text-sm">Remove the saved {name} settings? You will have to enter them again to use this app.</p>
          {r.error && <p role="alert" className="text-sm text-terracotta-dark">{r.error}</p>}
          <div className="flex flex-wrap gap-3">
            <button disabled={removing} className={primary}>Remove</button>
            <button type="button" onClick={() => show(null)} className={outline}>Keep</button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => show("edit")} aria-label={`${shown ? "Change" : "Add"} ${name}`} className={outline}>{shown ? "Change" : "Add"}</button>
          {shown && <button type="button" onClick={() => show("remove")} aria-label={`Remove ${name}`} className="min-h-11 px-2 text-sm underline">Remove</button>}
        </div>
      )}
    </li>
  );
}
