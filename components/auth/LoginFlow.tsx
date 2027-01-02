"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Field, btn, inputCls } from "@/components/ui/primitives";
import { IChevronLeft } from "@/components/ui/Icons";
import { store, type User } from "@/lib/store";
import { ApiError, api, sendSavedLikes } from "@/lib/api";

type Step = "contact" | "otp" | "profile";
type Me = Pick<User, "name" | "email" | "phone" | "whatsapp">;

/** Only pages of this site: a login link must not be able to send the buyer elsewhere. */
const ownPage = (p: string | null) => (p && /^\/(?![/\\])/.test(p) ? p : null);

/**
 * 2. Login and register. The code goes to the buyer's email, and the mobile number is linked to that account.
 * SMS codes need DLT registration, so the mobile number is not checked yet (see lib/server/buyers.ts).
 */
export default function LoginFlow() {
  const router = useRouter();
  const next = ownPage(useSearchParams().get("next"));
  const [step, setStep] = useState<Step>("contact");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState(true);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const address = email.trim().toLowerCase();

  const go = (to: Step) => {
    setError("");
    setNote("");
    setStep(to);
  };
  /** Runs one request at a time and shows its error. */
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We couldn't reach PropGuroo. Please check your internet and try again.");
    }
    setBusy(false);
  };

  const requestCode = () =>
    run(async () => {
      let already = "";
      try {
        await api("/api/session/code", { method: "POST", json: { email: address } });
      } catch (e) {
        if (!(e instanceof ApiError && e.data.sent)) throw e;
        already = e.message;
      }
      setNote(already || (step === "otp" ? "We sent a new code." : ""));
      if (!already) setOtp(["", "", "", "", "", ""]);
      setStep("otp");
      setTimeout(() => boxes.current[0]?.focus(), 350);
    });

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return setError("Please enter a valid email address.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a valid 10-digit mobile number.");
    requestCode();
  };

  const enter = (me: Me, isNew: boolean) => {
    store.login({ name: me.name, email: me.email, phone: me.phone, whatsapp: me.whatsapp, onboarded: !isNew });
    sendSavedLikes();
    router.push(next ?? (isNew ? "/welcome-tour" : "/home"));
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.join("").length < 6) return setError("Enter the 6-digit code.");
    run(async () => {
      const { user } = await api<{ user: Me | null }>("/api/session", { method: "POST", json: { email: address, phone: digits, code: otp.join("") } });
      if (user) enter(user, false);
      else go("profile");
    });
  };

  const finish = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!consent) return setError("Please accept the terms and privacy policy to continue.");
    run(async () => {
      const { user } = await api<{ user: Me }>("/api/session/signup", { method: "POST", json: { name: name.trim(), phone: digits, whatsapp, consent } }).catch((e) => {
        // Too long since the code: only a new code helps.
        if (e instanceof ApiError && e.status === 401) setStep("contact");
        throw e;
      });
      enter(user, true);
    });
  };

  const setDigit = (i: number, v: string) => {
    const d = v.replace(/\D/g, "");
    if (d.length > 1) {
      const all = d.slice(0, 6).split("");
      setOtp((o) => o.map((_, k) => all[k] ?? ""));
      boxes.current[Math.min(5, all.length)]?.focus();
      return;
    }
    setOtp((o) => o.map((x, k) => (k === i ? d : x)));
    if (d && i < 5) boxes.current[i + 1]?.focus();
  };

  const slide = { initial: { opacity: 0, x: 30 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -30 }, transition: { duration: 0.3 } };

  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden md:block">
        <div className="absolute inset-0 animate-kenburns">
          <Image src="/images/villa-terrace.jpg" alt="" fill priority sizes="55vw" className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent" />
        <div className="absolute bottom-0 p-12 text-limewash">
          <p className="max-w-md font-serif text-[40px] leading-tight">The right home. The right price. Someone on your side.</p>
          <p className="mt-3 max-w-md text-limewash/80">One login to save homes, book site visits and open full 3D walkthroughs.</p>
        </div>
      </div>

      <div className="flex flex-col px-6 py-8 md:px-14">
        <Link href="/" aria-label="PropGuroo home">
          <Logo size="sm" />
        </Link>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <AnimatePresence mode="wait">
            {step === "contact" && (
              <motion.form key="contact" {...slide} onSubmit={sendOtp} noValidate>
                <h1 className="font-serif text-[34px] leading-tight">Log in or sign up</h1>
                <p className="mb-7 mt-2 text-charcoal/70">We&apos;ll email you a one-time code. Your mobile number is linked to your account so your advisor can call you.</p>
                <Field label="Email">
                  <input autoFocus className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
                </Field>
                <Field label="Mobile number">
                  <div className="flex">
                    <span className="grid h-12 place-items-center rounded-l-xl border border-r-0 border-cement-light bg-cement-light/60 px-3 text-sm text-charcoal/70">+91</span>
                    <input className={`${inputCls} rounded-l-none`} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" />
                  </div>
                </Field>
                {error && <p role="alert" className="mb-4 text-sm text-terracotta-dark">{error}</p>}
                <button type="submit" className={`${btn.primary} w-full rounded-xl`} disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
                <div className="my-6 flex items-center gap-3 text-xs text-cement">
                  <span className="h-px flex-1 bg-cement-light" /> or <span className="h-px flex-1 bg-cement-light" />
                </div>
                <button type="button" disabled className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-cement-light bg-white text-[15px] font-medium text-charcoal/50" title="Google sign-in is not connected yet">
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.6 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                  Continue with Google (coming soon)
                </button>
              </motion.form>
            )}

            {step === "otp" && (
              <motion.form key="otp" {...slide} onSubmit={verify} noValidate>
                <button type="button" onClick={() => go("contact")} className="mb-4 inline-flex items-center gap-1 text-sm text-charcoal/70 hover:text-terracotta">
                  <IChevronLeft size={16} /> Change email or number
                </button>
                <h1 className="font-serif text-[34px] leading-tight">Enter the code</h1>
                <p className="mb-7 mt-2 text-charcoal/70">Sent to <span className="break-all font-medium text-charcoal">{address}</span>. It works for 5 minutes. Check your spam folder too.</p>
                <div className="mb-5 flex justify-between gap-2">
                  {otp.map((d, i) => (
                    <motion.input
                      key={i}
                      ref={(el) => {
                        boxes.current[i] = el;
                      }}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      value={d}
                      onChange={(e) => setDigit(i, e.target.value)}
                      onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && boxes.current[i - 1]?.focus()}
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      aria-label={`Digit ${i + 1}`}
                      className="h-14 w-full rounded-xl border border-cement-light bg-white text-center text-xl font-semibold tabular outline-none focus:border-terracotta focus:ring-2 focus:ring-terracotta/15"
                    />
                  ))}
                </div>
                {note && <p role="status" className="mb-4 text-sm text-charcoal/75">{note}</p>}
                {error && <p role="alert" className="mb-4 text-sm text-terracotta-dark">{error}</p>}
                <button type="submit" className={`${btn.primary} w-full rounded-xl`} disabled={busy}>{busy ? "Please wait…" : "Verify"}</button>
                <button type="button" onClick={requestCode} disabled={busy} className="mt-4 text-sm font-medium text-charcoal/70 underline hover:text-terracotta">
                  Send a new code
                </button>
              </motion.form>
            )}

            {step === "profile" && (
              <motion.form key="profile" {...slide} onSubmit={finish} noValidate>
                <h1 className="font-serif text-[34px] leading-tight">Welcome to PropGuroo</h1>
                <p className="mb-7 mt-2 text-charcoal/70">Just your name, so your advisor knows who to ask for.</p>
                <Field label="Your name">
                  <input autoFocus className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </Field>
                <label className="mb-3 flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />
                  Send me visit confirmations and updates on WhatsApp
                </label>
                <label className="mb-5 flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-terracotta" />
                  <span>
                    I agree to the <Link href="/legal/terms" className="underline">terms</Link> and <Link href="/legal/privacy" className="underline">privacy policy</Link>
                  </span>
                </label>
                {error && <p role="alert" className="mb-4 text-sm text-terracotta-dark">{error}</p>}
                <button type="submit" className={`${btn.primary} w-full rounded-xl`} disabled={busy}>{busy ? "Please wait…" : "Continue"}</button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
