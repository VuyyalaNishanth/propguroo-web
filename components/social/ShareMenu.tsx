"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ICheck, ILink, IPlus, IShare, IUsers, IWhatsApp } from "@/components/ui/Icons";
import { api, useApi } from "@/lib/api";
import { formatPrice, isHotDeal, leadUnit, priceRange, saving, type Project } from "@/lib/data";
import { useStore } from "@/lib/store";

/** Plain-text property summary used by every share route. */
export function shareText(p: Project) {
  const u = leadUnit(p);
  const [lo, hi] = priceRange(p);
  const deal = isHotDeal(u) ? saving(u) : null;
  const configs = p.units[0].kind === "plot" ? "Plots" : `${[...new Set(p.units.map((x) => x.bhk))].join(", ")} BHK ${p.units[0].kind === "flat" ? "flats" : p.units[0].kind + "s"}`;
  const price = deal ? `${u.label} at ${formatPrice(u.priceLakh)} (save ${formatPrice(deal.lakh, { trim: true })}, Hot Deal)` : `${formatPrice(lo)}${hi !== lo ? ` – ${formatPrice(hi)}` : ""}`;
  return [`${p.name} by ${p.builder}`, `${p.locality}, Bangalore`, `${configs} · ${p.status} · ${p.possession}`, price, `RERA ${p.rera}`].join("\n");
}

type GroupLite = { id: string; name: string; projects: { slug: string }[]; members: unknown[] };

export default function ShareMenu({ p, variant = "pill", align = "right" }: { p: Project; variant?: "pill" | "icon" | "link"; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setCanNative(typeof navigator !== "undefined" && !!navigator.share), []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const url = () => `${window.location.origin}/project/${p.slug}`;
  const native = async () => {
    try {
      await navigator.share({ title: p.name, text: shareText(p), url: url() });
      setOpen(false);
    } catch {
      /* cancelled */
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText(p)}\n${url()}`);
    } catch {
      /* clipboard blocked */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const wa = () => `https://wa.me/?text=${encodeURIComponent(`${shareText(p)}\n${url()}`)}`;

  const trigger =
    variant === "icon"
      ? "grid size-10 place-items-center rounded-full bg-white/95 text-charcoal shadow transition hover:bg-white hover:text-terracotta"
      : variant === "link"
        ? "inline-flex items-center gap-1.5 text-xs font-medium text-charcoal/70 hover:text-terracotta"
        : "inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-charcoal shadow-soft ring-1 ring-charcoal/10 transition hover:text-terracotta";

  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-charcoal transition hover:bg-limewash";

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" className={trigger} aria-label={`Share ${p.name}`}>
        <IShare size={variant === "link" ? 14 : 17} />
        {variant !== "icon" && <span>Share</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16 }}
            className={`band-light z-[60] rounded-2xl bg-white p-2 text-charcoal shadow-lift ring-1 ring-charcoal/10 max-md:fixed max-md:inset-x-3 max-md:bottom-[calc(76px+env(safe-area-inset-bottom))] md:absolute md:top-full md:mt-2 md:w-[290px] ${align === "right" ? "md:right-0" : "md:left-0"}`}
          >
            <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.12em] text-cement">Share this home</p>
            {canNative && (
              <button type="button" role="menuitem" onClick={native} className={row}>
                <IShare size={18} /> Share via…
              </button>
            )}
            <a role="menuitem" href={wa()} target="_blank" rel="noopener noreferrer" className={row} onClick={() => setOpen(false)}>
              <IWhatsApp size={18} /> WhatsApp
            </a>
            <button type="button" role="menuitem" onClick={copy} className={row}>
              {copied ? <ICheck size={18} className="text-sage" /> : <ILink size={18} />} {copied ? "Details and link copied" : "Copy details and link"}
            </button>
            <div className="my-1.5 h-px bg-charcoal/8" />
            <AddToGroup slug={p.slug} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "Add to a Group Buy" list inside the share menu. */
export function AddToGroup({ slug }: { slug: string }) {
  const user = useStore((s) => s.user);
  const { data, reload } = useApi<{ groups: GroupLite[] }>(user ? "/api/groups" : null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-limewash disabled:opacity-60";

  if (!user)
    return (
      <Link href={`/login?next=/project/${slug}`} className={row + " font-medium"}>
        <IUsers size={18} /> Log in to add to a Group Buy
      </Link>
    );

  const add = async (id: string) => {
    setBusy(id);
    try {
      await api(`/api/groups/${id}/projects`, { method: "POST", json: { slug } });
      await reload();
      setMsg("Added. Your group can see it now.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setMsg("Give your group a name.");
    setBusy("new");
    try {
      await api("/api/groups", { method: "POST", json: { name, project: slug } });
      await reload();
      setNaming(false);
      setName("");
      setMsg("Group created with this home in it.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.12em] text-cement">Add to a Group Buy</p>
      <div className="max-h-[180px] overflow-y-auto">
        {data?.groups.map((g) => {
          const inIt = g.projects.some((x) => x.slug === slug);
          return (
            <button key={g.id} type="button" disabled={inIt || busy === g.id} onClick={() => add(g.id)} className={row}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sand-soft text-mud">
                <IUsers size={15} />
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">{g.name}</span>
              {inIt ? <ICheck size={16} className="text-sage" /> : <span className="text-xs text-cement">{g.members.length} in</span>}
            </button>
          );
        })}
      </div>
      {naming ? (
        <form onSubmit={create} className="flex gap-2 px-2 py-1.5">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Family, Office friends" className="h-9 min-w-0 flex-1 rounded-lg border border-cement-light px-3 text-sm outline-none focus:border-terracotta" />
          <button type="submit" disabled={busy === "new"} className="h-9 rounded-lg bg-terracotta px-3 text-sm font-semibold text-white disabled:opacity-60">
            Create
          </button>
        </form>
      ) : (
        <button type="button" onClick={() => setNaming(true)} className={row + " font-medium text-terracotta"}>
          <IPlus size={18} /> New group with this home
        </button>
      )}
      {msg && <p className="px-3 pb-1 text-xs text-charcoal/70">{msg}</p>}
    </div>
  );
}
