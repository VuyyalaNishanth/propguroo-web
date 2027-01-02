import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEGAL_PAGES } from "@/lib/legal";
import { SITE } from "@/lib/data";

/**
 * 21. Legal pages. FINAL WORDING MUST COME FROM THE COMPANY'S LAWYER — the text below only states
 * commitments already made in the PRD and architecture doc, and marks the rest as pending.
 */
const PAGES: Record<string, { title: string; points: string[] }> = {
  privacy: {
    title: "Privacy policy",
    points: [
      "We collect your name, mobile number and, if you give it or open an account, email, so your PropGuroo advisor can help you buy a home. We send your login codes to that email.",
      "Your number is visible only to your assigned advisor, the business development manager for that project and the President. It is never shared with other agents or sold to third parties.",
      "If you agree, we also share your name, number and the home you asked about with the builder of that property. We record when you agreed. You can enquire without agreeing.",
      "Analytics run only after you accept cookies.",
      "You can ask us to delete your data from My account, in line with India's Digital Personal Data Protection Act, 2023.",
    ],
  },
  terms: { title: "Terms of use", points: ["Listings, prices and availability are provided by builders and can change; your advisor confirms them before you pay anything."] },
  rera: {
    title: "RERA disclaimer",
    points: [
      `PropGuroo Realty is a real estate agent under Karnataka RERA, registration number ${SITE.reraAgentNo}.`,
      "Every project listed carries its own Karnataka RERA registration number on its page.",
      "Pre-launch projects are not listed on this website.",
    ],
  },
  cookies: { title: "Cookie policy", points: ["We keep a 30-day first-party cookie with the campaign or channel-partner link you arrived from, so the right partner is credited.", "Analytics and advertising cookies are set only after you accept them."] },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return LEGAL_PAGES.map((page) => ({ page }));
}
type Props = { params: Promise<{ page: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PAGES[(await params).page];
  return p ? { title: p.title } : {};
}

export default async function LegalPage({ params }: Props) {
  const p = PAGES[(await params).page];
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-[760px] px-5 pb-24 pt-12 md:px-8 md:pt-16">
      <h1 className="font-serif text-[40px] leading-tight">{p.title}</h1>
      <p className="mt-4 rounded-xl bg-sand-soft px-4 py-3 text-sm text-mud">Draft for the pilot build. The full legal text is pending review by PropGuroo&apos;s lawyer.</p>
      <ul className="mt-8 space-y-4 text-[17px] leading-relaxed">
        {p.points.map((t) => (
          <li key={t} className="border-l-2 border-sand pl-4">{t}</li>
        ))}
      </ul>
    </article>
  );
}
