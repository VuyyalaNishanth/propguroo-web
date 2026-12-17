import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardRow } from "@/components/sections/Sections";
import { AskButton, FeedbackButton } from "@/components/builders/BuilderActions";
import { Reveal } from "@/components/ui/primitives";
import { BUILDERS, getBuilder, liveProjects } from "@/lib/builders";

/**
 * Builder page: where the /builders wheel lands. Properties, about the company, reviews and feedback,
 * excellence. Everything in [brackets] is a placeholder: fill from the builder's own profile and from
 * real buyer reviews once collected. Never invent reviews or awards.
 */

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return BUILDERS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = getBuilder((await params).slug);
  return { title: b ? `${b.name} | Builders` : "Builder" };
}

const TABS = [
  ["properties", "Properties"],
  ["about", "About"],
  ["reviews", "Reviews and feedback"],
  ["excellence", "Excellence"],
] as const;

export default async function BuilderPage({ params }: Props) {
  const b = getBuilder((await params).slug);
  if (!b) notFound();
  const projects = liveProjects(b);

  return (
    <div className="pb-24">
      {/* header */}
      <section className="mx-auto max-w-[1200px] px-5 pt-8 md:px-8 md:pt-12">
        <p className="text-sm text-charcoal/60">
          <Link href="/builders" className="hover:text-terracotta">
            Builders
          </Link>{" "}
          / {b.name}
        </p>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-5">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl text-lg font-bold text-white md:size-20 md:text-xl" style={{ background: b.tone }}>
              {b.mono}
            </span>
            <div>
              <h1 className="font-serif text-[40px] leading-none md:text-[56px]">{b.name}</h1>
              <p className="mt-2 text-[15px] text-charcoal/65">RERA-registered projects only · [One-line company tagline]</p>
            </div>
          </div>
          <AskButton name={b.name} />
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Since", b.since],
            ["Based in", b.hq],
            ["Projects delivered", b.delivered],
            ["Ongoing", b.ongoing],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white p-4 shadow-soft">
              <dt className="text-[11px] uppercase tracking-wider text-charcoal/50">{k}</dt>
              <dd className="mt-1 font-serif text-2xl">{v}</dd>
            </div>
          ))}
        </dl>
        <nav className="no-scrollbar sticky top-[68px] z-10 -mx-5 mt-8 flex gap-2 overflow-x-auto bg-limewash/90 px-5 py-3 backdrop-blur md:-mx-8 md:px-8">
          {TABS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-charcoal/15 bg-white px-4 py-2 text-sm font-medium transition hover:border-terracotta hover:text-terracotta">
              {label}
            </a>
          ))}
        </nav>
      </section>

      {/* properties */}
      <section id="properties" className="mx-auto mt-10 max-w-[1200px] scroll-mt-32 px-5 md:px-8">
        <h2 className="mb-5 font-serif text-[28px] md:text-[34px]">Properties</h2>
        {projects.length ? (
          <CardRow projects={projects} />
        ) : (
          <div className="rounded-[20px] border border-dashed border-charcoal/20 bg-white/60 p-8 text-center">
            <p className="font-serif text-xl">{b.name} listings are coming soon</p>
            <p className="mt-2 text-sm text-charcoal/65">Ask us and we&apos;ll share their current launches and Hot Deals directly.</p>
          </div>
        )}
      </section>

      {/* about */}
      <section id="about" className="mx-auto mt-16 max-w-[1200px] scroll-mt-32 px-5 md:px-8">
        <Reveal className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="font-serif text-[28px] md:text-[34px]">About {b.name}</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-charcoal/80">[About the company: history, founders and what they are known for. Two or three short paragraphs from the builder&apos;s own profile.]</p>
            <p className="mt-3 text-[16px] leading-relaxed text-charcoal/80">[Where they build in Bangalore, and the kinds of homes: apartments, villas, plotted layouts.]</p>
          </div>
          <ul className="space-y-3 rounded-[20px] bg-white p-6 shadow-soft">
            {["Head office", "Areas in Bangalore", "Home types", "RERA promoter number"].map((k) => (
              <li key={k} className="flex justify-between gap-4 border-b border-charcoal/8 pb-3 text-sm last:border-0 last:pb-0">
                <span className="text-charcoal/60">{k}</span>
                <span className="font-medium">[To add]</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* reviews and feedback */}
      <section id="reviews" className="mx-auto mt-16 max-w-[1200px] scroll-mt-32 px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-[28px] md:text-[34px]">Reviews and feedback</h2>
            <p className="mt-2 text-sm text-charcoal/65">From PropGuroo buyers only. Shown once verified.</p>
          </div>
          <FeedbackButton />
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-[240px_1fr]">
          <div className="rounded-[20px] bg-white p-6 text-center shadow-soft">
            <p className="font-serif text-[44px] leading-none">[x.x]</p>
            <p className="mt-1 text-gold" aria-hidden>
              ★★★★★
            </p>
            <p className="mt-2 text-sm text-charcoal/60">from [N] buyers</p>
            <ul className="mt-4 space-y-1.5 text-left text-[13px]">
              {["Construction quality", "On-time delivery", "After-sales support"].map((k) => (
                <li key={k} className="flex justify-between">
                  <span className="text-charcoal/65">{k}</span>
                  <span className="font-medium">[x.x]</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <figure key={i} className="rounded-[20px] border border-dashed border-charcoal/20 bg-white/60 p-6">
                <blockquote className="text-[15px] leading-relaxed text-charcoal/70">[Verified buyer review {i}: to be collected after handover.]</blockquote>
                <figcaption className="mt-4 text-sm text-charcoal/55">[Buyer name] · [Project] · [Month Year]</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* excellence */}
      <section id="excellence" className="mx-auto mt-16 max-w-[1200px] scroll-mt-32 px-5 md:px-8">
        <h2 className="font-serif text-[28px] md:text-[34px]">Excellence</h2>
        <p className="mt-2 text-sm text-charcoal/65">Awards, certifications and milestones, as published by the builder.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Award", "Award", "Certification", "Milestone"].map((k, i) => (
            <div key={i} className="rounded-[20px] bg-white p-5 shadow-soft">
              <span className="grid size-10 place-items-center rounded-full bg-sand-soft text-gold" aria-hidden>
                ★
              </span>
              <p className="mt-3 font-serif text-lg">[{k} name]</p>
              <p className="mt-1 text-sm text-charcoal/60">[Awarding body · Year]</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
