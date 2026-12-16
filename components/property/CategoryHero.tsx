"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import CategoryBar from "./CategoryBar";
import PlotsAerial from "./PlotsAerial";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Photo header for a category page (New Launch): the photo slowly settles in and drifts on scroll,
 * the text sits on a soft dark wash on the left, a slim glass category bar sits at the foot,
 * and the bottom edge fades into the limewash page so the filters below continue it.
 */
export default function CategoryHero({
  slug,
  src,
  art,
  pos = "center",
  eyebrow,
  title,
  accent,
  accentClass = "text-sand",
  blurb,
  facts,
}: {
  slug: string;
  src?: string;
  art?: "plots";
  pos?: string;
  eyebrow: string;
  title: string;
  accent?: string;
  accentClass?: string;
  blurb: string;
  facts: string[];
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "18%"]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const textFade = useTransform(scrollYProgress, [0, 0.6], [1, reduce ? 1 : 0.2]);

  const item = (i: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: 0.15 + i * 0.1, duration: 0.7, ease: EASE },
  });

  return (
    <section ref={ref} className="relative isolate -mt-[68px] flex min-h-[640px] flex-col justify-end overflow-hidden bg-charcoal text-limewash md:min-h-[min(78svh,760px)]">
      {/* photo */}
      <motion.div aria-hidden style={{ y: imgY }} className="absolute inset-0 -z-10">
        <motion.div className="absolute inset-0" initial={{ scale: reduce ? 1 : 1.12 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: EASE }}>
          {art === "plots" ? (
            <PlotsAerial className="absolute inset-0 size-full" />
          ) : (
            src && <Image src={src} alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: pos }} />
          )}
        </motion.div>
      </motion.div>
      {/* washes: left for the text, top for the header, bottom melting into the page */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1f1d1b]/90 via-[#1f1d1b]/55 to-transparent max-md:bg-[#1f1d1b]/55" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-[#1f1d1b]/65 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[46%] bg-gradient-to-t from-[#1f1d1b]/85 via-[#1f1d1b]/30 to-transparent" />

      <motion.div style={{ y: textY, opacity: textFade }} className="mx-auto w-full max-w-[1200px] px-5 pt-[120px] md:px-8">
        <motion.p {...item(0)} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-limewash backdrop-blur-sm">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-terracotta/80" />
            <span className="relative size-2 rounded-full bg-terracotta" />
          </span>
          {eyebrow}
        </motion.p>
        <motion.h1 {...item(1)} className="mt-5 max-w-[640px] font-serif text-[44px] leading-[1.02] md:text-[72px]">
          {title}
          {accent && (
            <>
              <br />
              <span className={`italic ${accentClass}`}>{accent}</span>
            </>
          )}
        </motion.h1>
        <motion.p {...item(2)} className="mt-5 max-w-[480px] text-[16.5px] leading-relaxed text-limewash/85 md:text-[18px]">
          {blurb}
        </motion.p>
        <motion.ul {...item(3)} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-limewash/80">
          {facts.map((f) => (
            <li key={f} className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D8C3A5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {f}
            </li>
          ))}
        </motion.ul>
      </motion.div>

      <motion.div {...item(4)} className="mx-auto mt-10 w-full max-w-[1200px] px-5 pb-8 md:mt-14 md:px-8 md:pb-10">
        <CategoryBar active={slug} glass />
      </motion.div>
    </section>
  );
}
