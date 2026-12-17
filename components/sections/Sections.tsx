"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Fragment, useEffect, useRef, useState } from "react";
import PropertyCard from "@/components/property/PropertyCard";
import HeroSearch from "@/components/property/HeroSearch";
import WalkScene from "./WalkScene";
import ServicesStory from "@/components/sections/ServicesStory";
import { BeachDoodles, BeachScene } from "@/components/sections/BeachScene";
import CategoryBar from "@/components/property/CategoryBar";
import { Reveal, SectionHeading, btn, rise, stagger } from "@/components/ui/primitives";
import { IArrowRight, ICube, IPhone, IPlay, ISearch, IUser, IWhatsApp } from "@/components/ui/Icons";
import { useLead } from "@/components/leads/LeadProvider";
import { BUILDERS } from "@/lib/builders";
import { LOCALITIES, PROJECTS, SERVICES, hasWalkthrough, projectsIn, type Project } from "@/lib/data";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- Hero ---------- */
/** Background film for the hero: built from the site's own photos (public/videos). Phones get the 720p file.
 *  Reduced-motion users see the still poster. */
function HeroVideo() {
  const reduce = useReducedMotion();
  return (
    <video
      className="absolute inset-0 size-full object-cover"
      poster="/videos/hero-poster.jpg"
      autoPlay={!reduce}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
    >
      <source src="/videos/hero-720.mp4" type="video/mp4" media="(max-width: 767px)" />
      <source src="/videos/hero-1080.webm" type="video/webm" />
      <source src="/videos/hero-1080.mp4" type="video/mp4" />
    </video>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, reduce ? 1 : 0.2]);
  const words = ["The", "right", "home.", "The", "right", "price.", "Someone", "on", "your", "side."];

  return (
    <>
      {/* full-screen video hero; pulled up under the transparent header (68px) */}
      <section ref={ref} className="relative isolate -mt-[68px] flex min-h-[100svh] flex-col overflow-hidden bg-charcoal">
        <motion.div style={{ y }} className="absolute inset-0 -z-10">
          <HeroVideo />
          {/* legibility: darker on the left where the text is, a top band for the header, a bottom band into the page */}
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal/85 via-charcoal/50 to-charcoal/10 max-md:bg-charcoal/60" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-charcoal/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-charcoal/50 to-transparent" />
        </motion.div>

        <motion.div style={{ opacity: fade }} className="mx-auto my-auto w-full max-w-[1200px] px-5 pb-8 pt-[100px] md:px-8 md:pt-[110px]">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-sand">
            Bangalore&apos;s buyer-only property advisors
          </motion.p>
          <h1 className="max-w-[760px] font-serif text-[44px] leading-[1.02] text-limewash md:text-[64px]">
            {words.map((w, i) => (
              <Fragment key={i}>
                <span className="-my-[0.18em] inline-block overflow-hidden py-[0.18em] align-top">
                  <motion.span className="inline-block" initial={reduce ? false : { y: "130%" }} animate={{ y: 0 }} transition={{ delay: 0.08 * i, duration: 0.7, ease: EASE }}>
                    {w}&nbsp;
                  </motion.span>
                </span>
                {/* one sentence per line */}
                {w.endsWith(".") && i < words.length - 1 && <br />}
              </Fragment>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }} className="mt-5 max-w-[460px] text-[17px] leading-relaxed text-limewash/85">
            We work only for buyers. Compare RERA-registered homes from Bangalore&apos;s leading builders, pick up ready homes 5–10% below market, and walk through selected homes in 3D before you visit.
          </motion.p>
          <div className="mt-10">
            <HeroSearch />
          </div>
        </motion.div>
      </section>
      {/* categories sit just below the video: seen only once the visitor scrolls */}
      <div className="mx-auto w-full max-w-[1200px] px-5 pt-8 md:px-8 md:pt-10">
        <CategoryBar active="" slim />
      </div>
    </>
  );
}

/* ---------- Trust numbers ---------- */
/** counts up from 0 when it scrolls into view */
function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, to]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

/** Live counts from the site's own data (builder list + projects), so they stay true as listings grow. */
export function TrustNumbers() {
  const items = [
    { value: <CountUp to={BUILDERS.filter((b) => !b.soon).length} />, label: "Leading builders" },
    { value: <CountUp to={PROJECTS.length} />, label: "Projects to compare" },
    { value: "5–10%", label: "Below market on Hot Deals" },
  ];
  return (
    <motion.ul
      variants={stagger}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true }}
      className="mx-auto mt-10 flex max-w-[760px] items-center justify-center divide-x divide-sand px-5 md:mt-12"
    >
      {items.map((it) => (
        <motion.li key={it.label} variants={rise} className="flex-1 px-3 text-center md:px-6">
          <p className="font-serif text-[26px] leading-none text-charcoal md:text-[30px]">{it.value}</p>
          <p className="mt-1.5 text-[12px] text-charcoal/65 md:text-[13px]">{it.label}</p>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/* ---------- Hot Deals strip ---------- */
export function HotDealsStrip({ limit = 3, carousel }: { limit?: number; carousel?: boolean }) {
  const deals = projectsIn("hot-deals").slice(0, limit);
  return (
    <section className="mx-auto mt-16 max-w-[1200px] px-5 md:mt-20 md:px-8" aria-labelledby="hd">
      <SectionHeading
        eyebrow="Hot Deals · limited units"
        title={<span id="hd">Move-in ready. Priced below market.</span>}
        action={
          <Link href="/hot-deals" className="group inline-flex items-center gap-1 border-b border-terracotta pb-0.5 text-sm font-medium">
            See all Hot Deals <IArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        }
      />
      <CardRow projects={deals} carousel={carousel} countdown />
    </section>
  );
}

export function CardRow({ projects, carousel, countdown }: { projects: Project[]; carousel?: boolean; countdown?: boolean }) {
  if (carousel) {
    return (
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8">
        {projects.map((p, i) => (
          <Reveal key={p.slug} delay={i * 0.06} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[31.5%]">
            <PropertyCard p={p} showCountdown={countdown} />
          </Reveal>
        ))}
      </div>
    );
  }
  return (
    <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p, i) => (
        <motion.div key={p.slug} variants={rise}>
          <PropertyCard p={p} priority={i < 3} showCountdown={countdown} />
        </motion.div>
      ))}
    </motion.div>
  );
}

/* ---------- How it works ---------- */
const KeyIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="8" cy="8" r="4.5" />
    <path d="m11.2 11.2 8.3 8.3m-3-3 2.2-2.2m-4.7-.3 1.8-1.8" />
  </svg>
);

/** The four steps light up in turn while a line travels from one stage to the next, then the loop restarts. */
export function HowItWorks() {
  const steps = [
    { t: "Shortlist with confidence", d: "Every listing is a RERA-registered builder project, with its RERA number shown.", icon: <ISearch size={20} /> },
    { t: "Walk through first", d: "Explore selected homes room by room in 3D, so you only visit the ones worth your weekend.", icon: <ICube size={20} /> },
    { t: "Visit with your advisor", d: "We book the site visit and come with you to ask the hard questions.", icon: <IUser size={20} /> },
    { t: "Book at the negotiated price", d: "We then manage the agreement, home loan and registration until you have the keys.", icon: <KeyIcon size={20} /> },
  ];
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0); // the stage the line has reached
  useEffect(() => {
    if (reduce) return setStep(steps.length - 1);
    if (!inView) return;
    // walk 0 → 3, hold on the last stage, then start again
    const t = setTimeout(() => setStep((s) => (s >= steps.length - 1 ? 0 : s + 1)), step >= steps.length - 1 ? 2600 : 1500);
    return () => clearTimeout(t);
  }, [inView, step, reduce, steps.length]);

  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:mt-28 md:px-8">
      <SectionHeading eyebrow="How it works" title="One advisor, from shortlist to keys" />
      <div ref={ref}>
        <motion.ol variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }} className="grid gap-8 md:grid-cols-4 md:gap-6">
          {steps.map((s, i) => {
            const on = i <= step;
            const now = i === step;
            return (
              <motion.li key={s.t} variants={rise} className="relative">
                {/* track to the next stage, and the travelling line on top of it */}
                {i < steps.length - 1 && (
                  <span aria-hidden className="absolute left-[60px] top-[25px] hidden h-[2px] w-[calc(100%-44px)] rounded-full bg-sand/60 md:block">
                    <motion.span
                      className="absolute inset-0 origin-left rounded-full bg-terracotta"
                      initial={false}
                      animate={{ scaleX: i < step ? 1 : 0 }}
                      transition={{ duration: i < step ? 1 : 0.4, ease: EASE }}
                    />
                    {i === step - 1 && !reduce && (
                      <motion.span
                        className="absolute -top-[3px] size-2 rounded-full bg-terracotta shadow-[0_0_0_4px_rgb(194_99_58/0.2)]"
                        initial={{ left: "0%" }}
                        animate={{ left: "100%" }}
                        transition={{ duration: 1, ease: EASE }}
                      />
                    )}
                  </span>
                )}
                <motion.span
                  className={`relative grid size-[52px] place-items-center rounded-full ring-1 transition-colors duration-500 ${on ? "bg-terracotta text-white ring-terracotta" : "bg-limewash text-terracotta ring-sand"}`}
                  animate={now && !reduce ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                >
                  {now && !reduce && (
                    <motion.span
                      key={step}
                      className="absolute inset-0 rounded-full ring-2 ring-terracotta"
                      initial={{ scale: 1, opacity: 0.7 }}
                      animate={{ scale: 1.6, opacity: 0 }}
                      transition={{ duration: 1.2, ease: "easeOut" }}
                    />
                  )}
                  {s.icon}
                </motion.span>
                <h3 className={`mt-4 text-[17px] font-semibold transition-colors duration-500 ${on ? "text-charcoal" : "text-charcoal/55"}`}>{s.t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal/70">{s.d}</p>
              </motion.li>
            );
          })}
        </motion.ol>
      </div>
    </section>
  );
}

/* ---------- 3D walkthrough banner ---------- */
export function WalkthroughBanner() {
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:mt-28 md:px-8">
      <Reveal>
        <div className="relative isolate grid items-center overflow-hidden rounded-[24px] bg-gradient-to-br from-sand-soft via-[#f3e9da] to-limewash md:grid-cols-[0.9fr_1.1fr]">
          <div aria-hidden className="absolute -left-24 -top-24 -z-10 size-72 rounded-full bg-terracotta/10 blur-3xl" />
          <div className="px-7 pb-2 pt-10 md:px-12 md:py-14">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">3D walkthrough</p>
            <h2 className="mt-3 font-serif text-[32px] leading-[1.08] md:text-[42px]">
              Open the door. Walk every room. <span className="italic text-terracotta">From your sofa.</span>
            </h2>
            <p className="mt-4 max-w-[420px] text-[15.5px] leading-relaxed text-charcoal/70">See the layout, the light and which way each room faces, on your phone or laptop, before you travel.</p>
            <Link href="/project/cement-park-residences/3-bhk-east/walk" className={`${btn.primary} mt-7`}>
              <IPlay size={16} /> Try a walkthrough
            </Link>
          </div>
          <div className="self-end pt-4 [mask-image:linear-gradient(to_right,transparent,black_10%)] md:pt-8">
            <WalkScene className="block h-auto w-full" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Services: one expert, start to keys ---------- */
export function ServicesGrid() {
  return <ServicesStory />;
}

/* ---------- Talk to an expert banner ---------- */
export function ExpertBanner() {
  const open = useLead();
  return (
    <section className="mx-auto mb-20 mt-20 max-w-[1200px] px-5 md:mb-28 md:mt-28 md:px-8">
      <Reveal>
        {/* beach vibes: doodles across the banner, the expert relaxing in the right corner */}
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-b from-[#bfe3ec] via-[#e6f2f1] to-[#f6ecdc] text-charcoal">
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-[70%] bg-[radial-gradient(ellipse_at_60%_20%,rgb(255_214_110/0.45),rgb(255_214_110/0.1)_45%,transparent_70%)]" />
          <BeachDoodles />
          <div className="relative grid items-end md:grid-cols-[1fr_440px]">
            <div className="max-w-[540px] px-7 pb-8 pt-10 md:px-12 md:py-14">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">Sit back. We&apos;ll handle the rest.</p>
              <h2 className="mt-3 font-serif text-[30px] leading-tight md:text-[38px]">Talk to a PropGuroo advisor</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-charcoal/75">
                One advisor for your whole purchase. Your number stays with us and is never sold to other agents.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => open({ kind: "callback" })} className={btn.primary}>
                  <IPhone size={17} /> Request a call
                </button>
                <button type="button" onClick={() => open({ kind: "whatsapp" })} className={btn.outline + " bg-white/60"}>
                  <IWhatsApp size={18} /> WhatsApp
                </button>
              </div>
            </div>
            <div className="self-end px-4 md:px-0">
              <BeachScene />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Locality marquee ---------- */
export function LocalityMarquee() {
  const row = [...LOCALITIES, ...LOCALITIES];
  return (
    <div className="mt-20 overflow-hidden border-y border-charcoal/10 py-5 md:mt-28" aria-label="Localities we cover">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap hover:[animation-play-state:paused]">
        {[...row, ...row].map((l, i) => (
          <Link key={i} href={`/search?loc=${l.slug}`} className="font-serif text-2xl text-charcoal/50 transition hover:text-terracotta md:text-3xl">
            {l.name} <span className="mx-6 text-sand">✦</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------- New Launch spotlight ---------- */
export function NewLaunchSpotlight() {
  const p = PROJECTS.find((x) => x.slug === "ochre-heights")!;
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:px-8">
      <Reveal>
        <Link href={`/project/${p.slug}`} className="group relative isolate block overflow-hidden rounded-[24px]">
          <div className="absolute inset-0 -z-10 transition-transform duration-[1.2s] ease-out group-hover:scale-105">
            <Image src={p.image} alt={p.name} fill sizes="(min-width: 1200px) 1140px, 100vw" className="object-cover" />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-charcoal/85 via-charcoal/30 to-transparent" />
          <div className="flex min-h-[380px] flex-col justify-end p-7 text-limewash md:min-h-[460px] md:p-12">
            <span className="w-fit rounded-full bg-limewash px-3 py-1 text-xs font-semibold text-charcoal">New Launch spotlight</span>
            <h2 className="mt-4 font-serif text-[36px] leading-tight md:text-[48px]">{p.name}</h2>
            <p className="mt-2 max-w-[520px] text-limewash/85">{p.summary}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
              View project <IArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}

/* ---------- Explore by locality tiles ---------- */
export function LocalityTiles() {
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:px-8">
      <SectionHeading eyebrow="Bangalore pilot" title="Explore by locality" />
      <motion.ul variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {LOCALITIES.map((l, i) => {
          const count = PROJECTS.filter((p) => p.localitySlug === l.slug).length;
          return (
            <motion.li key={l.slug} variants={rise}>
              <Link href={`/search?loc=${l.slug}`} className="group relative block overflow-hidden rounded-[var(--radius-card)] bg-sand-soft p-5 transition hover:bg-sand">
                <svg aria-hidden viewBox="0 0 200 100" className="absolute inset-0 h-full w-full opacity-40 transition-opacity group-hover:opacity-60">
                  <path d={`M0 ${60 + (i % 3) * 8} C 50 ${30 + i * 4}, 120 ${90 - i * 5}, 200 ${40 + i * 3}`} stroke="#7A5C43" strokeWidth="1.2" fill="none" />
                  <path d={`M${30 + i * 20} 0 L ${80 + i * 10} 100`} stroke="#8E8C87" strokeWidth="0.8" fill="none" />
                  <circle cx={70 + i * 15} cy={50 + (i % 2) * 10} r="4" fill="#C2633A" />
                </svg>
                <div className="relative">
                  <h3 className="font-serif text-xl">{l.name}</h3>
                  <p className="mt-1 text-xs text-charcoal/70">{l.note}</p>
                  <p className="mt-6 text-sm font-medium">
                    {count} {count === 1 ? "project" : "projects"}
                  </p>
                </div>
              </Link>
            </motion.li>
          );
        })}
      </motion.ul>
    </section>
  );
}

/* ---------- Walk-in-3D picks (preview plays on hover) ---------- */
export function WalkPicks() {
  const picks = PROJECTS.filter(hasWalkthrough);
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:px-8">
      <SectionHeading eyebrow="Walk in 3D" title="Walk through before you visit" />
      <div className="grid gap-5 md:grid-cols-2">
        {picks.map((p) => {
          const unit = p.units.find((u) => u.rooms)!;
          return <WalkPreview key={p.slug} href={`/project/${p.slug}/${unit.slug}/walk`} title={`${p.name} · ${unit.label}`} rooms={unit.rooms!.map((r) => r.image)} />;
        })}
        <Reveal className="flex flex-col justify-center rounded-[var(--radius-card)] border border-dashed border-cement p-8">
          <ICube size={28} className="text-mud" />
          <h3 className="mt-4 font-serif text-2xl">More walkthroughs coming</h3>
          <p className="mt-2 text-sm text-charcoal/70">We&apos;re adding 3D walkthroughs to more homes every month. Ask your advisor which homes have one today.</p>
        </Reveal>
      </div>
    </section>
  );
}

function WalkPreview({ href, title, rooms }: { href: string; title: string; rooms: string[] }) {
  const [i, setI] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const start = () => {
    if (timer.current) return;
    timer.current = setInterval(() => setI((x) => (x + 1) % rooms.length), 1100);
  };
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setI(0);
  };
  return (
    <Reveal>
      <Link href={href} onMouseEnter={start} onMouseLeave={stop} onFocus={start} onBlur={stop} className="group relative block aspect-[16/10] overflow-hidden rounded-[var(--radius-card)]">
        {rooms.map((src, k) => (
          <motion.div key={src + k} className="absolute inset-0" animate={{ opacity: k === i ? 1 : 0, scale: k === i ? 1.06 : 1 }} transition={{ opacity: { duration: 0.6 }, scale: { duration: 1.4, ease: "linear" } }}>
            <Image src={src} alt="" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
          </motion.div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-limewash">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-sand">Hover to preview</p>
            <h3 className="mt-1 font-serif text-xl">{title}</h3>
          </div>
          <span className="grid size-12 place-items-center rounded-full bg-terracotta transition group-hover:scale-110">
            <IPlay size={18} />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}
