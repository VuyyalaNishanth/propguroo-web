"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Field, btn, inputCls } from "@/components/ui/primitives";
import { ICheck } from "@/components/ui/Icons";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";

const SIZES = [
  ["2-3", "2–3 buyers"],
  ["4-6", "4–6 buyers"],
  ["7+", "7 or more"],
  ["not-sure", "Not sure yet"],
] as const;
const BUDGETS = ["Under ₹1 Cr", "₹1–2 Cr", "₹2–5 Cr", "₹5 Cr+"];

export default function WaitlistForm() {
  const user = useStore((s) => s.user);
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState("");
  const [groupSize, setGroupSize] = useState("");
  const [budget, setBudget] = useState("");
  const [interest, setInterest] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | boolean>(null);
  // prefill from the logged-in user once the browser store is read
  useEffect(() => {
    if (!user) return;
    setName((n) => n || user.name);
    setPhone((p) => p || user.phone);
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    setBusy(true);
    setError("");
    try {
      const r = await api<{ duplicate: boolean }>("/api/waitlist", { method: "POST", json: { name, phone: digits, email, groupSize, budget, interest, consent } });
      setDone(r.duplicate);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const chip = (on: boolean) => `h-10 rounded-full px-4 text-sm font-medium ring-1 transition ${on ? "bg-navy text-[#f5f2ec] ring-navy" : "bg-white text-charcoal ring-charcoal/15 hover:ring-charcoal/40"}`;

  return (
    <div className="band-light rounded-[22px] bg-white p-5 shadow-lift md:p-7">
      <AnimatePresence mode="wait">
        {done !== null ? (
          <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="py-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-sage text-white">
              <ICheck size={28} />
            </span>
            <h3 className="mt-4 font-serif text-[26px]">{done ? "You're already on the list" : "You're on the waitlist"}</h3>
            <p className="mx-auto mt-2 max-w-[380px] text-charcoal/70">
              {done ? "We've updated your details." : "Your PropGuroo advisor will call when a Group Buy opens for your budget."} Meanwhile, you can start a group and invite people from your account.
            </p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate initial={false} exit={{ opacity: 0 }}>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Your name">
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Mobile number">
                <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" />
              </Field>
            </div>
            <Field label="Email (optional)">
              <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" />
            </Field>
            <fieldset className="mb-4">
              <legend className="mb-1.5 text-sm font-medium text-charcoal">How many buyers in your group?</legend>
              <div className="flex flex-wrap gap-2">
                {SIZES.map(([v, l]) => (
                  <button key={v} type="button" aria-pressed={groupSize === v} onClick={() => setGroupSize(v)} className={chip(groupSize === v)}>
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mb-4">
              <legend className="mb-1.5 text-sm font-medium text-charcoal">Budget per home</legend>
              <div className="flex flex-wrap gap-2">
                {BUDGETS.map((b) => (
                  <button key={b} type="button" aria-pressed={budget === b} onClick={() => setBudget(b)} className={chip(budget === b)}>
                    {b}
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label="What are you looking for? (optional)">
              <input className={inputCls} value={interest} onChange={(e) => setInterest(e.target.value)} maxLength={300} placeholder="e.g. 3 BHK flats near Whitefield, ready to move" />
            </Field>
            <label className="mb-4 flex items-start gap-3 text-sm text-charcoal/75">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#c2633a]" />
              <span>Contact me on phone or WhatsApp about Group Buy. My number goes only to my PropGuroo advisor.</span>
            </label>
            {error && <p role="alert" className="mb-3 text-sm text-terracotta-dark">{error}</p>}
            <button type="submit" disabled={busy} className={`${btn.primary} w-full rounded-xl`}>
              {busy ? "Joining…" : "Join the waitlist"}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
