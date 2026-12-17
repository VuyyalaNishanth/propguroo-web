import type { Metadata } from "next";
import Image from "next/image";
import ServiceRequestContact from "@/components/account/ContactForm";
import { Reveal } from "@/components/ui/primitives";
import { SITE } from "@/lib/data";

export const metadata: Metadata = {
  title: "About PropGuroo Realty: buyer-only property advisors in Bangalore",
  description: "PropGuroo Realty helps people buy homes in Bangalore. We work only for buyers, list RERA-registered projects only, and our fee is paid by the builder.",
};

const PILLARS = [
  { t: "Curated, not crowded", d: "Only RERA-registered builder projects, each with its RERA number. No duplicate or broker listings." },
  { t: "A real price edge", d: "On every Hot Deal you see the builder price, our price and your saving in lakh." },
  { t: "One advisor, start to finish", d: "One person who knows your brief, your budget and your deadlines. Your number is never sold to other agents." },
  { t: "See it before you go", d: "Walk through selected homes in 3D and check which way each room faces, so you make fewer wasted trips." },
];

/** 19. About and contact. */
export default function AboutPage() {
  return (
    <div className="pb-24">
      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-12 md:grid-cols-2 md:px-8 md:pt-16">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">About PropGuroo</p>
          <h1 className="mt-3 font-serif text-[40px] leading-tight md:text-[54px]">We sit on the buyer&apos;s side of the table.</h1>
          <p className="mt-5 text-[17px] leading-relaxed text-charcoal/80">
            Buying a home is the biggest cheque most families ever write, and most of the people around the deal work for the seller. PropGuroo Realty works only for the buyer. We help you shortlist, compare, visit, negotiate and complete your purchase of a new or ready home in Bangalore.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-charcoal/80">
            Our fee is paid by the builder. When a completed project has a few homes left unsold, we negotiate them 5–10% below market and offer them to you as Hot Deals. We&apos;re starting with Bangalore, so we can do one city properly.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="relative aspect-[4/3] overflow-hidden rounded-[24px]">
          <Image src="/images/living-bright.jpg" alt="" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
        </Reveal>
      </section>
      <section className="mx-auto mt-20 grid max-w-[1200px] gap-4 px-5 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
        {PILLARS.map((p, i) => (
          <Reveal key={p.t} delay={i * 0.06} className="rounded-[20px] bg-white p-6 shadow-soft">
            <h2 className="font-serif text-xl">{p.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{p.d}</p>
          </Reveal>
        ))}
      </section>
      <section id="contact" className="mx-auto mt-20 grid max-w-[1200px] scroll-mt-24 gap-10 px-5 md:grid-cols-2 md:px-8">
        <Reveal>
          <h2 className="font-serif text-[34px]">Contact</h2>
          <dl className="mt-6 space-y-4 text-[15px]">
            <div><dt className="text-charcoal/60">Office</dt><dd className="font-medium">{SITE.office}</dd></div>
            <div><dt className="text-charcoal/60">Phone</dt><dd className="font-medium"><a href={`tel:+91${SITE.phone}`} className="hover:text-terracotta">{SITE.phoneDisplay}</a> (help desk)</dd></div>
            <div><dt className="text-charcoal/60">Email</dt><dd className="font-medium"><a href={`mailto:${SITE.email}`} className="hover:text-terracotta">{SITE.email}</a></dd></div>
            <div><dt className="text-charcoal/60">RERA agent no.</dt><dd className="font-medium">{SITE.reraAgentNo}</dd></div>
          </dl>
          <div className="mt-6 grid h-48 place-items-center rounded-[var(--radius-card)] border border-dashed border-cement text-sm text-charcoal/60">Office map (Google Maps key needed)</div>
        </Reveal>
        <Reveal delay={0.1} className="rounded-[20px] bg-white p-6 shadow-lift md:p-8">
          <h2 className="mb-5 font-serif text-2xl">Ask us anything</h2>
          <ServiceRequestContact />
        </Reveal>
      </section>
    </div>
  );
}
