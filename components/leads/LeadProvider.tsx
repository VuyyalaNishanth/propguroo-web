"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Drawer, Field, btn, inputCls } from "@/components/ui/primitives";
import { ICheck } from "@/components/ui/Icons";
import { PROJECTS, SERVICES, SITE, formatPrice, getProject } from "@/lib/data";
import { store, useStore } from "@/lib/store";

export type LeadKind = "site-visit" | "expert" | "callback" | "whatsapp" | "service" | "commercial-notify" | "emi" | "city-notify" | "help";

interface OpenArgs {
  kind: LeadKind;
  project?: string;
  unit?: string;
  service?: string;
  /** city slug, for "tell me when you open in …" */
  city?: string;
}

const Ctx = createContext<{ open: (a: OpenArgs) => void } | null>(null);

export function useLead() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLead outside LeadProvider");
  return c.open;
}

const TITLES: Record<LeadKind, string> = {
  "site-visit": "Book a site visit",
  expert: "Talk to an advisor",
  callback: "Request a callback",
  whatsapp: "Chat on WhatsApp",
  service: "Request this service",
  "commercial-notify": "Notify me",
  emi: "EMI calculator",
  "city-notify": "Tell me when you open here",
  help: "Help desk: request a call back",
};

export function LeadProvider({ children }: { children: ReactNode }) {
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const [isOpen, setOpen] = useState(false);
  const open = useCallback((a: OpenArgs) => {
    // WhatsApp opens the chat directly once the business number is configured.
    if (a.kind === "whatsapp" && SITE.whatsapp) {
      const p = a.project ? getProject(a.project) : undefined;
      const text = encodeURIComponent(`Hi PropGuroo, I'm interested${p ? ` in ${p.name}` : ""}.`);
      window.open(`https://wa.me/${SITE.whatsapp}?text=${text}`, "_blank", "noopener");
      return;
    }
    setArgs(a);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Drawer open={isOpen} onClose={close} title={args ? TITLES[args.kind] : ""}>
        {args?.kind === "emi" ? <EmiCalculator project={args.project} unit={args.unit} /> : args ? <LeadForm key={JSON.stringify(args)} {...args} kind={args.kind} onDone={close} /> : null}
      </Drawer>
    </Ctx.Provider>
  );
}

/* ---------- Lead form ---------- */

function nextDays(n: number) {
  const out: Date[] = [];
  const d = new Date();
  for (let i = 1; out.length < n; i++) out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
  return out;
}
const SLOTS = ["10:00", "11:30", "13:00", "15:00", "16:30"];

export function LeadForm({
  kind,
  project,
  unit,
  service,
  city,
  onDone,
  inline,
}: OpenArgs & { onDone?: () => void; inline?: boolean }) {
  const user = useStore((s) => s.user);
  const known = useStore((s) => s.user ?? s.contact);
  const pathname = usePathname();
  const [name, setName] = useState(known?.name ?? "");
  const [phone, setPhone] = useState(known?.phone ?? "");
  const [projectSlug, setProjectSlug] = useState(project ?? "");
  const [day, setDay] = useState<number | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(!!user);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [dup, setDup] = useState(false);
  // Set only when this property's builder uses PropGuroo. The buyer decides whether they get the details.
  const [builder, setBuilder] = useState<string | null>(null);
  const [share, setShare] = useState(false);
  useEffect(() => {
    let on = true;
    setBuilder(null);
    setShare(false);
    if (projectSlug)
      fetch(`/api/builder-name?project=${encodeURIComponent(projectSlug)}`).then((r) => r.json()).then((d) => on && setBuilder(d.name ?? null)).catch(() => undefined);
    return () => {
      on = false;
    };
  }, [projectSlug]);
  const days = useMemo(() => nextDays(10), []);

  const p = projectSlug ? getProject(projectSlug) : undefined;
  const svc = service ? SERVICES.find((s) => s.slug === service) : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a valid 10-digit mobile number.");
    let when: string | undefined;
    if (kind === "site-visit") {
      if (day === null || !slot) return setError("Please pick a day and a time slot.");
      const [h, m] = slot.split(":").map(Number);
      const d = days[day];
      when = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).toISOString();
    }
    if (!consent) return setError("Please accept the terms and privacy policy.");

    setStatus("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name: name.trim(), phone: digits, project: projectSlug || undefined, unit, service, city, when, message: message || undefined, sourcePage: pathname, shareWith: builder && share ? builder : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      store.setContact({ name: name.trim(), phone: digits });
      store.addEnquiry({ id: data.id, kind, project: projectSlug || undefined, unit, when, createdAt: new Date().toISOString(), status: "New" });
      setDup(!!data.duplicate);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="py-6 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-sage text-white">
          <ICheck size={30} strokeWidth={2.4} />
        </motion.span>
        <h3 className="font-serif text-2xl">{dup ? "We already have your request" : "Request received"}</h3>
        <p className="mx-auto mt-2 max-w-xs text-[15px] text-charcoal/75">
          {dup
            ? "Your PropGuroo advisor will add this to your existing enquiry."
            : kind === "site-visit"
              ? "Your advisor will call to confirm the visit, then send the details on WhatsApp."
              : kind === "commercial-notify"
                ? "We'll tell you as soon as commercial listings go live."
                : kind === "city-notify"
                  ? "We'll tell you as soon as homes in your city are listed."
                  : kind === "help"
                    ? "Our help desk will call you back shortly."
                : "Your PropGuroo advisor will call you shortly."}
        </p>
        {onDone && (
          <button type="button" onClick={onDone} className={`${btn.primary} mt-7 w-full`}>
            Done
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      {kind === "site-visit" && !project && (
        <Field label="Project">
          <select className={inputCls} value={projectSlug} onChange={(e) => setProjectSlug(e.target.value)}>
            <option value="">Any project — help me choose</option>
            {PROJECTS.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name} · {x.locality}
              </option>
            ))}
          </select>
        </Field>
      )}
      {(p || svc) && !inline && (
        <div className="mb-5 rounded-2xl bg-cement-light/70 p-4 text-sm">
          <p className="font-semibold">{p ? p.name : svc!.title}</p>
          <p className="text-charcoal/70">{p ? `${p.locality} · from ${formatPrice(Math.min(...p.units.map((u) => u.priceLakh)))}` : svc!.short}</p>
        </div>
      )}

      <Field label="Your name">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </Field>
      <Field label="Mobile number">
        <div className="flex">
          <span className="grid h-12 place-items-center rounded-l-xl border border-r-0 border-cement-light bg-cement-light/60 px-3 text-sm text-charcoal/70">+91</span>
          <input className={`${inputCls} rounded-l-none`} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" />
        </div>
      </Field>

      {kind === "site-visit" && (
        <>
          <p className="mb-2 text-sm font-medium">Pick a day</p>
          <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
            {days.map((d, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setDay(i)}
                className={`flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 text-xs transition ${day === i ? "border-terracotta bg-terracotta text-white" : "border-cement-light bg-white hover:border-sand"}`}
              >
                <span className="opacity-80">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                <span className="text-lg font-semibold leading-tight">{d.getDate()}</span>
                <span className="opacity-80">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm font-medium">Pick a time</p>
          <div className="mb-5 flex flex-wrap gap-2">
            {SLOTS.map((s) => (
              <button key={s} type="button" onClick={() => setSlot(s)} className={`h-10 rounded-full border px-4 text-sm tabular transition ${slot === s ? "border-terracotta bg-terracotta text-white" : "border-cement-light bg-white hover:border-sand"}`}>
                {s}
              </button>
            ))}
          </div>
        </>
      )}

      {(kind === "expert" || kind === "service" || kind === "whatsapp" || kind === "help") && (
        <Field label="Anything we should know? (optional)">
          <textarea className={`${inputCls} h-24 resize-none py-3`} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Budget, preferred areas, questions…" />
        </Field>
      )}

      {!user && (
        <label className="mb-4 flex items-start gap-3 text-sm text-charcoal/80">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />
          <span>
            I agree to the <a className="underline" href="/legal/terms">terms</a> and <a className="underline" href="/legal/privacy">privacy policy</a>, and to be contacted by my PropGuroo advisor.
          </span>
        </label>
      )}

      {builder && (
        <label className="mb-4 flex items-start gap-3 text-sm text-charcoal/80">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />
          <span>Share my name and number with {builder}, the builder of this property. (optional)</span>
        </label>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-terracotta/10 px-4 py-3 text-sm text-terracotta-dark">
          {error}
        </p>
      )}

      <button type="submit" disabled={status === "sending"} className={`${btn.primary} w-full`}>
        {status === "sending" ? "Sending…" : kind === "site-visit" ? "Confirm site visit" : kind === "commercial-notify" || kind === "city-notify" ? "Notify me" : "Request a call"}
      </button>
      <p className="mt-4 text-center text-xs text-cement">{p ? "Your number goes to your PropGuroo advisor, and to the builder only if you agree. It is never sold to other agents." : "Your number goes only to your PropGuroo advisor and is never sold to other agents."}</p>
    </form>
  );
}

/* ---------- EMI calculator ---------- */

function Slider({ label, value, set, min, max, step, fmt }: { label: string; value: number; set: (v: number) => void; min: number; max: number; step: number; fmt: (v: number) => string }) {
  return (
    <div className="mb-6">
      <div className="mb-2 flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular">{fmt(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-terracotta" aria-label={label} />
    </div>
  );
}



function EmiCalculator({ project, unit }: { project?: string; unit?: string }) {
  const p = project ? getProject(project) : undefined;
  const u = p?.units.find((x) => x.slug === unit) ?? p?.units[0];
  const price = (u?.priceLakh ?? 150) * 100000;
  const [down, setDown] = useState(20);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  const loan = price * (1 - down / 100);
  const r = rate / 1200;
  const n = years * 12;
  const emi = r ? (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : loan / n;
  const total = emi * n;
  const inr = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");


  return (
    <div>
      <div className="mb-6 rounded-2xl bg-charcoal p-5 text-limewash">
        <p className="text-sm opacity-75">Monthly EMI</p>
        <p className="font-serif text-4xl tabular">{inr(emi)}</p>
        <p className="mt-2 text-xs opacity-70">
          Loan {inr(loan)} · Total repayment {inr(total)}
        </p>
      </div>
      <p className="mb-5 text-sm text-charcoal/70">
        Home price: <strong className="text-charcoal">{u ? `${formatPrice(u.priceLakh)} (${p!.name}, ${u.label})` : formatPrice(150)}</strong>
      </p>
      <Slider label="Down payment" value={down} set={setDown} min={10} max={60} step={5} fmt={(v) => `${v}%`} />
      <Slider label="Interest rate" value={rate} set={setRate} min={6.5} max={12} step={0.05} fmt={(v) => `${v.toFixed(2)}%`} />
      <Slider label="Tenure" value={years} set={setYears} min={5} max={30} step={1} fmt={(v) => `${v} years`} />
      <p className="text-xs text-cement">Indicative only. Your actual rate depends on the bank and your profile; ask your advisor for a home loan eligibility check.</p>
    </div>
  );
}
