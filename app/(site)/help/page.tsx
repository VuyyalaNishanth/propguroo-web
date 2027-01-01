import type { Metadata } from "next";
import Link from "next/link";
import { HelpDeskLinks } from "@/components/layout/HelpMenu";
import HelpCallback from "@/components/layout/HelpCallback";
import { Reveal } from "@/components/ui/primitives";
import { SITE } from "@/lib/data";

export const metadata: Metadata = {
  title: "Help and support",
  description: `PropGuroo help desk: call ${SITE.phoneDisplay} or email ${SITE.email}. Help with homes, site visits, home loans, interiors and your account.`,
};

const FAQ = [
  { q: "How do I book a site visit?", a: "Open any project and tap Book a site visit. Pick a day and a time; your advisor calls to confirm and sends the details on WhatsApp." },
  { q: "How do I get help with a home loan?", a: "Send the form on the Home loan page. Our loan facilitator checks which lenders will fund your home and handles the process with you.", href: "/services/home-loan" },
  { q: "How does the 15% off on interiors work?", a: "If you buy your home through PropGuroo, you get a flat 15% off our interior service. Start in the 3D maker or fill the interiors enquiry form.", href: "/services/interiors" },
  { q: "Can you check the documents of a property?", a: "Yes. A property lawyer verifies the title, approvals and agreement, and explains the findings in plain language.", href: "/services/legal-check" },
  { q: "Which cities are you in?", a: "Bangalore for now. Pick another city from the location button at the top and ask us to tell you when we open there." },
  { q: "Who sees my phone number?", a: "Your PropGuroo advisor. The builder sees it only if you agree to share it. Your number is never sold to other agents." },
];

/** Help and support: help desk contacts, common questions, call back form. Bands alternate with no gaps. */
export default function HelpPage() {
  return (
    <>
      <section className="band-cream pb-12 pt-10 md:pb-14 md:pt-14">
        <div className="mx-auto max-w-[1200px] px-5 md:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">Help and support</p>
          <h1 className="mt-2 font-serif text-[40px] leading-tight md:text-[54px]">How can we help?</h1>
          <p className="mt-3 max-w-[560px] text-[17px] text-charcoal/75">Our help desk answers questions about homes, site visits, loans, interiors and your account.</p>
          <div className="mt-8">
            <HelpDeskLinks />
          </div>
        </div>
      </section>
      <section className="band-white py-12 md:py-16">
        <div className="mx-auto max-w-[900px] px-5 md:px-8">
          <h2 className="font-serif text-[28px] md:text-[34px]">Common questions</h2>
          <div className="mt-6 divide-y divide-charcoal/10 rounded-[22px] bg-limewash px-5 md:px-7">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-medium">
                  {f.q}
                  <span className="text-[22px] leading-none text-terracotta transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[15px] leading-relaxed text-charcoal/75">
                  {f.a}{" "}
                  {f.href && (
                    <Link href={f.href} className="font-semibold text-terracotta">
                      Open
                    </Link>
                  )}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="band-sand py-12 pb-28 md:py-16">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-5 md:grid-cols-[1fr_460px] md:px-8">
          <Reveal>
            <h2 className="font-serif text-[28px] md:text-[34px]">Prefer a call back?</h2>
            <p className="mt-2 max-w-[420px] text-[15.5px] text-charcoal/75">Leave your number and the help desk will call you. Or call us directly on {SITE.phoneDisplay}.</p>
          </Reveal>
          <div className="rounded-[22px] bg-white p-6 shadow-lift md:p-7">
            <HelpCallback />
          </div>
        </div>
      </section>
    </>
  );
}
