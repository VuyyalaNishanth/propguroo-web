"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { btn } from "@/components/ui/btn";
import { ICheck, IPhone } from "@/components/ui/Icons";
import { LOCALITIES, PROJECTS, SERVICES } from "@/lib/data";
import { store, useStore } from "@/lib/store";

/** One question on a service enquiry form. "chips" allows several answers; "select" and "pick" one. */
type Q =
  | { id: string; label: string; type: "select"; options: string[]; required?: boolean }
  | { id: string; label: string; type: "pick"; options: string[]; required?: boolean }
  | { id: string; label: string; type: "chips"; options: string[]; required?: boolean }
  | { id: string; label: string; type: "number"; placeholder?: string; suffix?: string; required?: boolean }
  | { id: string; label: string; type: "text"; placeholder?: string; required?: boolean };

const projectOptions = () => [...PROJECTS.map((p) => `${p.name}, ${p.locality}`), "Another project", "Not decided yet"];

/** Questions per service. Answers are sent to the advisor as the lead's message. */
export const ENQUIRY_FIELDS: Record<string, Q[]> = {
  interiors: [
    { id: "home", label: "Your home", type: "select", get options() { return projectOptions(); }, required: true },
    { id: "size", label: "Home type", type: "pick", options: ["2 BHK", "3 BHK", "4 BHK", "Villa or duplex"], required: true },
    { id: "rooms", label: "What do you need?", type: "chips", options: ["Full home", "Modular kitchen", "Wardrobes", "Living and dining", "Bedrooms", "False ceiling and lighting", "Bathrooms"], required: true },
    { id: "budget", label: "Rough budget", type: "select", options: ["Under ₹5 L", "₹5–10 L", "₹10–20 L", "₹20–40 L", "₹40 L +", "Not sure, advise me"] },
    { id: "when", label: "When do you get the keys?", type: "pick", options: ["Already have them", "In 3 months", "3–12 months", "Later"] },
  ],
  "home-loan": [
    { id: "home", label: "Home you want to buy", type: "select", get options() { return projectOptions(); }, required: true },
    { id: "value", label: "Property price", type: "number", placeholder: "e.g. 150", suffix: "₹ lakh", required: true },
    { id: "loan", label: "Loan amount needed", type: "number", placeholder: "e.g. 110", suffix: "₹ lakh", required: true },
    { id: "work", label: "You are", type: "pick", options: ["Salaried", "Self-employed", "Business owner", "NRI"], required: true },
    { id: "income", label: "Monthly take-home income", type: "select", options: ["Under ₹75k", "₹75k – 1.5 L", "₹1.5 – 3 L", "₹3 – 5 L", "₹5 L +"], required: true },
    { id: "emi", label: "Existing EMIs per month", type: "number", placeholder: "0 if none", suffix: "₹" },
    { id: "co", label: "Co-applicant?", type: "pick", options: ["No", "Spouse", "Parent", "Other"] },
  ],
  consultation: [
    { id: "purpose", label: "Buying for", type: "pick", options: ["Living in it", "Investment", "Both"], required: true },
    { id: "budget", label: "Budget", type: "select", options: ["Under ₹1 Cr", "₹1–2 Cr", "₹2–5 Cr", "₹5–10 Cr", "₹10 Cr +"], required: true },
    { id: "type", label: "Looking at", type: "chips", options: ["Flat", "Villa", "Duplex", "Plot", "Not sure"] },
    { id: "areas", label: "Preferred areas", type: "chips", options: [...LOCALITIES.map((l) => l.name), "Open to suggestions"] },
    { id: "office", label: "Office or school location (for commute)", type: "text", placeholder: "e.g. Manyata Tech Park" },
    { id: "when", label: "Planning to buy", type: "pick", options: ["This month", "In 3 months", "In 6 months", "Just exploring"] },
  ],
  "legal-check": [
    { id: "type", label: "Property type", type: "pick", options: ["New flat", "Resale flat", "Villa", "Plot"], required: true },
    { id: "stage", label: "Where are you in the purchase?", type: "pick", options: ["Before paying token", "Before sale agreement", "Before registration", "Already registered"], required: true },
    { id: "home", label: "Property", type: "select", get options() { return projectOptions(); } },
    { id: "docs", label: "Documents you have", type: "chips", options: ["Sale deed", "Mother deed", "EC", "Khata", "Approved plan", "RERA certificate", "Draft agreement", "None yet"] },
  ],
};

const DEFAULT_FIELDS: Q[] = [{ id: "note", label: "Anything we should know?", type: "text", placeholder: "Area, budget, timeline…" }];

const field =
  "h-12 w-full rounded-xl border border-charcoal/12 bg-white px-4 text-[15px] text-charcoal outline-none transition placeholder:text-charcoal/40 focus:border-terracotta focus:ring-2 focus:ring-terracotta/15";
const labelCls = "mb-1.5 block text-[13px] font-medium text-charcoal/80";
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-[13px] transition ${on ? "border-charcoal bg-charcoal text-limewash" : "border-charcoal/15 bg-white text-charcoal hover:border-charcoal/40"}`;

export default function ServiceEnquiry({
  service,
  title,
  prefill,
  submitLabel,
  extra,
}: {
  service: string;
  title?: string;
  prefill?: Record<string, string | string[]>;
  submitLabel?: string;
  /** added to the start of the message, e.g. the picks from the 3D maker */
  extra?: string;
}) {
  const user = useStore((s) => s.user);
  const known = useStore((s) => s.user ?? s.contact);
  const pathname = usePathname();
  const qs = ENQUIRY_FIELDS[service] ?? DEFAULT_FIELDS;
  const svc = SERVICES.find((s) => s.slug === service);
  const [name, setName] = useState(known?.name ?? "");
  const [phone, setPhone] = useState(known?.phone ?? "");
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(prefill ?? {});
  const [consent, setConsent] = useState(!!user);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [dup, setDup] = useState(false);

  const setA = (id: string, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));
  const toggle = (id: string, v: string) => {
    const cur = (answers[id] as string[] | undefined) ?? [];
    setA(id, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a valid 10-digit mobile number.");
    for (const q of qs) {
      const v = answers[q.id];
      if (q.required && (!v || (Array.isArray(v) && !v.length) || (typeof v === "string" && !v.trim()))) return setError(`Please fill “${q.label}”.`);
      if (q.type === "number" && v && (Number.isNaN(Number(v)) || Number(v) < 0)) return setError(`“${q.label}” should be a number.`);
    }
    if (service === "home-loan" && Number(answers.loan) > Number(answers.value)) return setError("The loan amount can't be more than the property price.");
    if (!consent) return setError("Please accept the terms and privacy policy.");

    const message = [extra ?? "", ...qs
      .map((q) => {
        const v = answers[q.id];
        const text = Array.isArray(v) ? v.join(", ") : v;
        return text ? `${q.label}: ${text}${q.type === "number" && q.suffix ? ` (${q.suffix})` : ""}` : "";
      })]
      .filter(Boolean)
      .join("; ")
      .slice(0, 1000);

    setStatus("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "service", name: name.trim(), phone: digits, service, message: message || undefined, sourcePage: pathname }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      store.setContact({ name: name.trim(), phone: digits });
      store.addEnquiry({ id: data.id, kind: "service", createdAt: new Date().toISOString(), status: "New" });
      setDup(!!data.duplicate);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "done")
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center py-10 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="mb-5 grid size-16 place-items-center rounded-full bg-sage text-white">
          <ICheck size={30} />
        </motion.span>
        <h3 className="font-serif text-[26px]">{dup ? "We already have your request" : "Enquiry received"}</h3>
        <p className="mt-2 max-w-[300px] text-[15px] text-charcoal/70">
          {dup
            ? "Your advisor will add this to your existing enquiry."
            : service === "home-loan"
              ? "Our loan facilitator will check lender availability for you and call you shortly."
              : "Your PropGuroo advisor will call you shortly."}
        </p>
      </motion.div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <h2 className="font-serif text-[24px] leading-tight md:text-[26px]">{title ?? `Enquire about ${svc?.title.toLowerCase() ?? "this service"}`}</h2>
      <div className="mt-5 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Your name</span>
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Full name" />
          </label>
          <label className="block">
            <span className={labelCls}>Mobile number</span>
            <span className="flex">
              <span className="grid h-12 place-items-center rounded-l-xl border border-r-0 border-charcoal/12 bg-sand-soft px-3 text-sm text-charcoal/70">+91</span>
              <input className={`${field} rounded-l-none`} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" />
            </span>
          </label>
        </div>

        {qs.map((q) => {
          const req = q.required ? <span className="text-terracotta"> *</span> : null;
          if (q.type === "select")
            return (
              <label key={q.id} className="block">
                <span className={labelCls}>
                  {q.label}
                  {req}
                </span>
                <select className={`${field} cursor-pointer`} value={(answers[q.id] as string) ?? ""} onChange={(e) => setA(q.id, e.target.value)}>
                  <option value="">Choose…</option>
                  {q.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            );
          if (q.type === "pick" || q.type === "chips")
            return (
              <fieldset key={q.id}>
                <legend className={labelCls}>
                  {q.label}
                  {req}
                  {q.type === "chips" && <span className="font-normal text-charcoal/50"> (pick any)</span>}
                </legend>
                <div className="flex flex-wrap gap-1.5">
                  {q.options.map((o) => {
                    const on = q.type === "pick" ? answers[q.id] === o : ((answers[q.id] as string[] | undefined) ?? []).includes(o);
                    return (
                      <button key={o} type="button" aria-pressed={on} onClick={() => (q.type === "pick" ? setA(q.id, o) : toggle(q.id, o))} className={chip(on)}>
                        {o}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          return (
            <label key={q.id} className="block">
              <span className={labelCls}>
                {q.label}
                {req}
              </span>
              <span className="relative block">
                <input
                  className={`${field} ${q.type === "number" && q.suffix ? "pr-20" : ""}`}
                  value={(answers[q.id] as string) ?? ""}
                  onChange={(e) => setA(q.id, e.target.value)}
                  inputMode={q.type === "number" ? "decimal" : undefined}
                  placeholder={q.placeholder}
                />
                {q.type === "number" && q.suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] text-charcoal/50">{q.suffix}</span>}
              </span>
            </label>
          );
        })}
      </div>

      {!user && (
        <label className="mt-4 flex items-start gap-2.5 text-[12.5px] leading-snug text-charcoal/65">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-terracotta" />
          <span>
            I agree to the <a className="underline" href="/legal/terms">terms</a> and <a className="underline" href="/legal/privacy">privacy policy</a>, and to be contacted by my PropGuroo advisor.
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-terracotta">
          {error}
        </p>
      )}
      <button type="submit" disabled={status === "sending"} className={`${btn.primary} mt-5 w-full`}>
        <IPhone size={18} /> {status === "sending" ? "Sending…" : (submitLabel ?? "Send enquiry")}
      </button>
    </form>
  );
}
