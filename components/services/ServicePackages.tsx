"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { IArrowRight, ICheck } from "@/components/ui/Icons";
import { SERVICES } from "@/lib/data";

const EASE = [0.22, 1, 0.36, 1] as const;
const PACKAGES = SERVICES.filter((s) => s.pkg);
const BUYING = SERVICES.filter((s) => !s.pkg);

/** Clickable service packages: each card opens its own page (/services/[slug]). */
export default function ServicePackages() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 md:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">Packages</p>
          <h2 className="mt-2 font-serif text-[30px] leading-tight md:text-[38px]">Everything after “I like this home”</h2>
          <p className="mt-2 max-w-[560px] text-[15.5px] text-charcoal/70">Tap a package to see what&apos;s included and send an enquiry.</p>
        </div>
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PACKAGES.map((s, i) => (
          <motion.li
            key={s.slug}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ delay: i * 0.07, duration: 0.55, ease: EASE }}
          >
            <Link href={`/services/${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-white shadow-soft ring-1 ring-charcoal/5 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="relative block aspect-[4/3] overflow-hidden">
                <Image src={s.pkg!.image} alt="" fill sizes="(min-width:1024px) 280px, (min-width:640px) 45vw, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-charcoal/55 via-transparent to-transparent" />
                <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[12px] font-semibold ${s.slug === "interiors" ? "bg-terracotta text-white" : "bg-white/90 text-charcoal"}`}>{s.pkg!.tag}</span>
                <span className="absolute bottom-3 left-4 right-4 font-serif text-[24px] leading-tight text-white">{s.title}</span>
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="text-[14.5px] leading-relaxed text-charcoal/75">{s.short}</span>
                <ul className="mt-4 space-y-1.5">
                  {s.pkg!.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2 text-[13.5px] text-charcoal/80">
                      <ICheck size={15} className="mt-0.5 shrink-0 text-sage" /> {x}
                    </li>
                  ))}
                </ul>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[15px] font-semibold text-terracotta">
                  View package <IArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        <span className="mr-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-charcoal/50">Buying help</span>
        {BUYING.map((s) => (
          <Link key={s.slug} href={`/services/${s.slug}`} className="inline-flex items-center gap-1 rounded-full border border-charcoal/15 bg-white px-4 py-2 text-[14px] transition hover:border-terracotta hover:text-terracotta">
            {s.title} <IArrowRight size={14} />
          </Link>
        ))}
      </div>
    </div>
  );
}
