"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/brand/Logo";
import { useLead } from "@/components/leads/LeadProvider";
import { ICheck, IChevronDown, IPhone, IShield, IUser, ISearch, IWhatsApp } from "@/components/ui/Icons";
import { btn } from "@/components/ui/primitives";
import { SERVICES } from "@/lib/data";
import { store, useStore } from "@/lib/store";
import GuideSection from "./GuideSection";

const EASE = [0.22, 1, 0.36, 1] as const;

const jump = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const l = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: object) => void } }).__lenis;
  if (l) l.scrollTo(el, { offset: -90 });
  else el.scrollIntoView({ behavior: "smooth" });
};

/* ---------------- Hero: a ring of services turning around the PropGuroo mark ---------------- */

function ServiceRing() {
  const reduce = useReducedMotion();
  const ring = SERVICES.map((s) => s.title.toUpperCase()).join("  •  ") + "  •  ";
  const chips = [
    { t: "Title checked", c: "bg-sage text-limewash", x: "left-0 top-[18%]", d: 0 },
    { t: "Best bank rate", c: "bg-white text-charcoal", x: "right-0 top-[30%]", d: 0.8 },
    { t: "Keys handed over", c: "bg-terracotta text-white", x: "left-[8%] bottom-[12%]", d: 1.6 },
  ];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[400px]">
      <div className="absolute inset-[6%] rounded-full bg-sand-soft" />
      <motion.svg
        viewBox="0 0 400 400"
        className="absolute inset-0 size-full"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        aria-hidden
      >
        <defs>
          <path id="svc-ring" d="M200 200m-158 0a158 158 0 1 1 316 0a158 158 0 1 1-316 0" />
        </defs>
        <circle cx="200" cy="200" r="178" fill="none" stroke="#7A5C43" strokeOpacity="0.2" strokeDasharray="2 8" />
        <text fontSize="15.5" fontWeight="700" letterSpacing="3.2" fill="#2B2A28" style={{ fontFamily: "var(--font-brand), sans-serif" }}>
          <textPath href="#svc-ring" textLength={2 * Math.PI * 158 - 6}>
            {ring}
          </textPath>
        </text>
      </motion.svg>
      {/* centre: the mark with a key hanging from it */}
      <div className="absolute inset-[27%] grid place-items-center rounded-full bg-limewash shadow-[0_24px_60px_-20px_rgb(43_42_40/0.45)]">
        <div className="flex flex-col items-center">
          <LogoMark size={92} />
          <span className="mt-1 font-brand text-[20px] font-semibold text-[#0E182A]">
            PropGur<span className="text-[#A57B45]">oo</span>
          </span>
        </div>
      </div>
      <motion.svg
        viewBox="0 0 60 110"
        className="absolute left-1/2 top-[72.5%] w-[6.5%] -translate-x-1/2"
        style={{ originX: 0.5, originY: 0 }}
        animate={reduce ? undefined : { rotate: [-10, 10, -10] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden
      >
        <path d="M30 0v18" stroke="#2B2A28" strokeWidth="3" />
        <circle cx="30" cy="34" r="14" fill="none" stroke="#A57B45" strokeWidth="7" />
        <path d="M30 48v54m0-18h12m-12 12h9" stroke="#A57B45" strokeWidth="7" strokeLinecap="round" />
      </motion.svg>
      {chips.map((c) => (
        <motion.span
          key={c.t}
          className={`absolute ${c.x} inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold shadow-[0_14px_30px_-14px_rgb(43_42_40/0.5)] ${c.c}`}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -8, 0] }}
          transition={{ opacity: { delay: 0.6 + c.d / 2 }, scale: { delay: 0.6 + c.d / 2 }, y: { duration: 3.6, repeat: Infinity, delay: c.d, ease: "easeInOut" } }}
        >
          <ICheck size={14} /> {c.t}
        </motion.span>
      ))}
    </div>
  );
}

function Hero() {
  const open = useLead();
  const words = ["One", "advisor.", "Shortlist", "to", "keys."];
  const reduce = useReducedMotion();
  return (
    <section className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 pb-6 pt-8 md:grid-cols-[1.05fr_1fr] md:px-8 md:pt-10">
      <div>
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
          Services
        </motion.p>
        <h1 className="mt-3 font-serif text-[40px] leading-[1.04] md:text-[58px]">
          {words.map((w, i) => (
            <span key={i} className="-mb-2 inline-block overflow-hidden pb-2 align-top">
              <motion.span
                className={`inline-block ${w === "keys." ? "italic text-terracotta" : ""}`}
                initial={reduce ? false : { y: "105%" }}
                animate={{ y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.7, ease: EASE }}
              >
                {w}&nbsp;
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-4 max-w-[440px] text-[16px] leading-relaxed text-charcoal/75">
          Choosing the home, negotiating the price, the loan, the legal checks and the paperwork. One PropGuroo advisor handles it all, and works only for you.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-7 flex flex-wrap gap-3">
          <button type="button" onClick={() => open({ kind: "expert" })} className={btn.primary}>
            <IPhone size={18} /> Talk to an advisor
          </button>
          <button type="button" onClick={() => jump("journey")} className={btn.outline}>
            Explore services
          </button>
        </motion.div>
      </div>
      <ServiceRing />
    </section>
  );
}

/* ---------------- Journey: a road that draws itself as you scroll ---------------- */

const JOURNEY = [
  { t: "Tell us", d: "Call, WhatsApp or the form." },
  { t: "Meet your advisor", d: "One person, start to finish." },
  { t: "Shortlist & visit", d: "Verified homes, visits arranged." },
  { t: "Checks & price", d: "Title checked, price negotiated." },
  { t: "Paperwork & loan", d: "Agreement, loan, registration." },
  { t: "Get your keys", d: "Handover, khata, interiors." },
];
const PTS: [number, number][] = [
  [90, 250],
  [294, 110],
  [498, 250],
  [702, 110],
  [906, 250],
  [1110, 110],
];
const VH = 350;
const ROAD = PTS.reduce((d, [x, y], i) => {
  if (i === 0) return `M${x} ${y}`;
  const [px, py] = PTS[i - 1];
  return `${d} C${px + 110} ${py} ${x - 110} ${y} ${x} ${y}`;
}, "");

function Journey() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 70%"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const line = useTransform(p, (v) => (reduce ? 1 : v));
  const [reached, setReached] = useState(reduce ? JOURNEY.length : 0);
  useMotionValueEvent(p, "change", (v) => !reduce && setReached(Math.min(JOURNEY.length, Math.floor(v * (JOURNEY.length - 1) + 1.05))));

  return (
    <section ref={ref} id="journey" className="mx-auto mt-14 max-w-[1200px] px-5 md:mt-16 md:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">The PropGuroo way</p>
        <h2 className="mt-2 font-serif text-[30px] leading-tight md:text-[38px]">Six steps from first call to keys</h2>
      </div>

      {/* desktop: winding road */}
      <div className="relative mt-4 hidden md:block">
        <svg viewBox={`0 0 1200 ${VH}`} className="w-full" aria-hidden>
          <path d={ROAD} fill="none" stroke="#D8C3A5" strokeWidth="22" strokeLinecap="round" />
          <path d={ROAD} fill="none" stroke="#F5F2EC" strokeWidth="2" strokeDasharray="10 12" />
          <motion.path d={ROAD} fill="none" stroke="#C2633A" strokeWidth="6" strokeLinecap="round" style={{ pathLength: line }} />
          {PTS.map(([x, y], i) => (
            <g key={i}>
              <motion.circle cx={x} cy={y} r="22" fill={i < reached ? "#C2633A" : "#F5F2EC"} stroke={i < reached ? "#C2633A" : "#D8C3A5"} strokeWidth="4" animate={{ scale: i < reached ? 1 : 0.85 }} />
              {i === PTS.length - 1 ? (
                <g transform={`translate(${x - 8} ${y - 10})`} stroke={i < reached ? "#F5F2EC" : "#7A5C43"} strokeWidth="2.6" fill="none" strokeLinecap="round">
                  <circle cx="5" cy="5" r="4.5" />
                  <path d="M8.5 8.5 16 16m-3-3 2.5-2.5M10.5 10.5 13 8" />
                </g>
              ) : (
                <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill={i < reached ? "#F5F2EC" : "#7A5C43"} style={{ fontFamily: "var(--font-brand), sans-serif" }}>
                  {i + 1}
                </text>
              )}
            </g>
          ))}
        </svg>
        {JOURNEY.map((j, i) => {
          const [x, y] = PTS[i];
          const below = y > VH / 2; // low points: label under; high points: label over
          return (
            <motion.div
              key={j.t}
              className="absolute w-[180px] -translate-x-1/2 text-center"
              style={{ left: `${(x / 1200) * 100}%`, top: below ? `${((y + 34) / VH) * 100}%` : undefined, bottom: below ? undefined : `${((VH - y + 34) / VH) * 100}%` }}
              animate={{ opacity: i < reached ? 1 : 0.35, y: i < reached ? 0 : 6 }}
              transition={{ duration: 0.4 }}
            >
              <p className="font-serif text-[18px] leading-tight">{j.t}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-charcoal/60">{j.d}</p>
            </motion.div>
          );
        })}
      </div>

      {/* phones: vertical road */}
      <ol className="relative mt-8 md:hidden">
        <span className="absolute bottom-4 left-[19px] top-4 w-1 rounded-full bg-sand" />
        <motion.span className="absolute left-[19px] top-4 w-1 origin-top rounded-full bg-terracotta" style={{ scaleY: line, bottom: 16 }} />
        {JOURNEY.map((j, i) => (
          <li key={j.t} className="relative flex gap-4 pb-6 last:pb-0">
            <span className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-4 text-sm font-bold transition-colors duration-300 ${i < reached ? "border-terracotta bg-terracotta text-limewash" : "border-sand bg-limewash text-mud"}`}>
              {i === JOURNEY.length - 1 ? (
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-label="Keys">
                  <circle cx="6" cy="6" r="4.5" />
                  <path d="M9.5 9.5 17 17m-3-3 2.5-2.5M11.5 11.5 14 9" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <div className={`pt-1.5 transition-opacity duration-300 ${i < reached ? "opacity-100" : "opacity-45"}`}>
              <p className="font-serif text-[19px] leading-tight">{j.t}</p>
              <p className="mt-0.5 text-[14px] text-charcoal/60">{j.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- Promises: a dark band of plain statements ---------------- */

const PROMISES = [
  { i: IShield, t: "Your number stays private", d: "Never sold to other agents." },
  { i: ICheck, t: "RERA-registered only", d: "If it isn't registered, we don't list it." },
  { i: IUser, t: "One advisor, all the way", d: "The person you meet first is with you at handover." },
  { i: ISearch, t: "Checked before you pay", d: "Title, approvals and dues verified before any money moves." },
];

function CallForm() {
  const user = useStore((st) => st.user);
  const pathname = usePathname();
  const open = useLead();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [service, setService] = useState("");
  const [consent, setConsent] = useState(!!user);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Please enter a valid 10-digit mobile number.");
    if (!consent) return setError("Please accept the terms and privacy policy.");
    const kind = service ? "service" : "callback";
    setStatus("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name: name.trim(), phone: digits, service: service || undefined, sourcePage: pathname }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      if (!user) store.login({ name: name.trim(), phone: digits, whatsapp: true });
      store.addEnquiry({ id: data.id, kind, createdAt: new Date().toISOString(), status: "New" });
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  const field = "h-12 w-full rounded-xl border border-charcoal/12 bg-white px-4 text-[15px] text-charcoal outline-none transition placeholder:text-charcoal/40 focus:border-terracotta focus:ring-2 focus:ring-terracotta/15";
  const label = "mb-1.5 block text-[13px] font-medium text-charcoal/80";

  if (status === "done")
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex h-full flex-col items-center justify-center py-10 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="mb-5 grid size-16 place-items-center rounded-full bg-sage text-white">
          <ICheck size={30} />
        </motion.span>
        <h3 className="font-serif text-[26px]">Request received</h3>
        <p className="mt-2 max-w-[280px] text-[15px] text-charcoal/70">Your PropGuroo advisor will call you shortly.</p>
      </motion.div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">Not sure where to start?</p>
      <h3 className="mt-2 font-serif text-[26px] leading-tight md:text-[30px]">Request a call</h3>

      <div className="mt-5 grid gap-3.5">
        <label className="block">
          <span className={label}>Your name</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Full name" />
        </label>
        <label className="block">
          <span className={label}>Mobile number</span>
          <span className="flex">
            <span className="grid h-12 place-items-center rounded-l-xl border border-r-0 border-charcoal/12 bg-sand-soft px-3 text-sm text-charcoal/70">+91</span>
            <input className={`${field} rounded-l-none`} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile" />
          </span>
        </label>
        <label className="block">
          <span className={label}>I want to…</span>
          <span className="relative block">
            <select className={`${field} cursor-pointer appearance-none pr-10`} value={service} onChange={(e) => setService(e.target.value)}>
              <option value="">Not sure yet, help me choose</option>
              {SERVICES.map((sv) => (
                <option key={sv.slug} value={sv.slug}>
                  {sv.title}
                </option>
              ))}
            </select>
            <IChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-charcoal/50" />
          </span>
        </label>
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
        <IPhone size={18} /> {status === "sending" ? "Sending…" : "Request a call"}
      </button>
      <button type="button" onClick={() => open({ kind: "whatsapp" })} className="mt-3 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-charcoal/70 transition hover:text-charcoal">
        <IWhatsApp size={17} /> Or chat on WhatsApp
      </button>
    </form>
  );
}

/** Promises (left, dark) and the call-back form (right, light) in one container. */
function PromiseAndCall() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-14 md:px-8 md:py-20">
      <div className="grid overflow-hidden rounded-[28px] bg-charcoal text-limewash md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-center px-6 py-9 md:px-12 md:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sand">Our promise</p>
          <h2 className="mt-2 font-serif text-[28px] leading-tight md:text-[36px]">
            Four things we <span className="italic text-terracotta">never</span> compromise on
          </h2>
          <ul className="mt-6">
            {PROMISES.map((p, k) => (
              <motion.li
                key={p.t}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: k * 0.08, duration: 0.5, ease: EASE }}
                className="group flex items-center gap-4 border-b border-limewash/12 py-4 first:pt-0 last:border-0 last:pb-0"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-limewash/10 text-sand transition-colors duration-300 group-hover:bg-terracotta group-hover:text-white">
                  <p.i size={19} />
                </span>
                <div>
                  <p className="font-serif text-[19px] leading-tight">{p.t}</p>
                  <p className="mt-0.5 text-[14px] text-limewash/60">{p.d}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
        <div className="p-3 md:p-4">
          <div className="h-full rounded-[22px] bg-limewash p-6 text-charcoal md:p-8">
            <CallForm />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ServicesHub() {
  return (
    <>
      <Hero />
      <GuideSection />
      <Journey />
      <PromiseAndCall />
    </>
  );
}
