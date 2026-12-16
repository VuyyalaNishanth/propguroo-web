import type { Metadata } from "next";
import Image from "next/image";
import ServiceRequestContact from "@/components/account/ContactForm";
import { Reveal } from "@/components/ui/primitives";
import { SITE } from "@/lib/data";

export const metadata: Metadata = { title: "About and contact" };

const PILLARS = [
  { t: "Curated, not crowded", d: "Only verified Karnataka builder projects, with the RERA number on every listing. No owner or agent spam." },
  { t: "A real price edge", d: "Hot Deals show the builder price, our price and your saving in lakh, on ready homes in completed projects." },
  { t: "One relationship manager", d: "Your number goes to PropGuroo only, never sold on to other agents." },
  { t: "Walk the home yourself", d: "Free movement with compass turning, not just a guided video, so you can decide with fewer site visits." },
];

/** 19. About and contact. */
export default function AboutPage() {
  return (
    <div className="pb-24">
      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-12 md:grid-cols-2 md:px-8 md:pt-16">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">About PropGuroo</p>
          <h1 className="mt-3 font-serif text-[40px] leading-tight md:text-[54px]">A property desk that works for the buyer</h1>
          <p className="mt-5 text-[17px] leading-relaxed text-charcoal/80">
            PropGuroo Realty is a Bangalore marketplace for people buying a home, not renting one. We work with Karnataka&apos;s top builders on new launches and on the ready, unsold homes left in completed projects, which we negotiate 5 to 10% below market and call Hot Deals.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-charcoal/80">We&apos;re piloting in Bangalore first.</p>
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
            <div><dt className="text-charcoal/60">Phone</dt><dd className="font-medium">{SITE.phone || "[Phone number]"}</dd></div>
            <div><dt className="text-charcoal/60">Email</dt><dd className="font-medium">{SITE.email || "[Email address]"}</dd></div>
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
