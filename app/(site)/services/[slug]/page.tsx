import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ServiceEnquiry from "@/components/services/ServiceEnquiry";
import { HelpDeskLinks } from "@/components/layout/HelpMenu";
import { Reveal } from "@/components/ui/primitives";
import { btn } from "@/components/ui/btn";
import { IArrowRight, ICheck, ICube } from "@/components/ui/Icons";
import { LENDERS, SERVICES } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = (await params).slug;
  const s = SERVICES.find((x) => x.slug === key);
  return s ? { title: `${s.title} in Bangalore`, description: s.does.slice(0, 158) } : {};
}

const HERO_IMG: Record<string, string> = {
  "new-purchase": "/images/cement-park.jpg",
  resale: "/images/apartments-blue.jpg",
  "plot-purchase": "/images/villa-pool.jpg",
};

/** 15. Service detail: what we do, package extras, the steps, documents you need, enquiry form, help desk. Bands alternate with no gaps. */
export default async function ServicePage({ params }: Props) {
  const key = (await params).slug;
  const s = SERVICES.find((x) => x.slug === key);
  if (!s) notFound();
  const img = s.pkg?.image ?? HERO_IMG[s.slug] ?? "/images/living-bright.jpg";

  return (
    <>
      {/* 1. hero */}
      <section className="band-cream pb-10 pt-8 md:pb-14 md:pt-10">
        <div className="mx-auto max-w-[1200px] px-5 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-charcoal/60">
            <Link href="/services" className="hover:text-terracotta">
              Services
            </Link>{" "}
            / <span className="text-charcoal">{s.title}</span>
          </nav>
          <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
            <Reveal>
              {s.pkg && <span className={`inline-block rounded-full px-3 py-1 text-[12.5px] font-semibold ${s.slug === "interiors" ? "bg-terracotta text-white" : "bg-sand-soft text-mud"}`}>{s.pkg.tag}</span>}
              <h1 className="mt-3 font-serif text-[40px] leading-[1.05] md:text-[54px]">{s.title}</h1>
              <p className="mt-4 max-w-[600px] text-[17px] leading-relaxed text-charcoal/80 md:text-[18px]">{s.does}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                {s.slug === "interiors" && (
                  <Link href="/3d-maker" className={btn.primary}>
                    <ICube size={18} /> Make with PropGuroo 3D maker
                  </Link>
                )}
                <a href="#enquiry" className={s.slug === "interiors" ? btn.outline : btn.primary}>
                  {s.slug === "home-loan" ? "Check loan availability" : "Send an enquiry"}
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.1} className="relative aspect-[4/3] overflow-hidden rounded-[26px] shadow-lift">
              <Image src={img} alt="" fill priority sizes="(min-width:1024px) 520px, 100vw" className="object-cover" />
              {s.slug === "interiors" && (
                <div className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-5 py-3 text-charcoal shadow-soft backdrop-blur">
                  <p className="font-serif text-[34px] leading-none text-terracotta">15% off</p>
                  <p className="mt-1 text-[13px] text-charcoal/70">for every PropGuroo buyer</p>
                </div>
              )}
            </Reveal>
          </div>
        </div>
      </section>

      {/* 2. package extras */}
      {s.slug === "interiors" && <InteriorOptions />}
      {s.slug === "home-loan" && <Lenders />}
      {s.pkg && s.slug !== "interiors" && s.slug !== "home-loan" && (
        <section className="band-white py-12 md:py-14">
          <div className="mx-auto max-w-[1200px] px-5 md:px-8">
            <h2 className="font-serif text-[28px] md:text-[32px]">What you get</h2>
            <ul className="mt-6 grid gap-3 md:grid-cols-3">
              {s.pkg.includes.map((x) => (
                <li key={x} className="flex items-start gap-3 rounded-2xl bg-limewash p-5 text-[15.5px]">
                  <ICheck size={20} className="mt-0.5 shrink-0 text-sage" /> {x}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 3. steps, documents and the enquiry form */}
      <section id="enquiry" className="band-sand scroll-mt-16 py-12 md:py-16">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 md:px-8 lg:grid-cols-[1fr_480px] lg:gap-12">
          <div>
            <Reveal>
              <h2 className="mb-6 font-serif text-[28px] md:text-[32px]">How it works</h2>
              <ol className="relative space-y-0 border-l-2 border-sand pl-8">
                {s.steps.map((st, i) => (
                  <li key={st} className="relative pb-7 last:pb-0">
                    <span className="absolute -left-[45px] grid size-8 place-items-center rounded-full bg-limewash font-serif text-sm text-terracotta ring-2 ring-sand">{i + 1}</span>
                    <p className="pt-1 text-[17px] font-medium">{st}</p>
                  </li>
                ))}
              </ol>
            </Reveal>
            <Reveal className="mt-12">
              <h2 className="mb-4 font-serif text-[26px]">What you&apos;ll need</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {s.needs.map((n) => (
                  <li key={n} className="flex items-start gap-3 rounded-xl bg-white p-4 text-[15px] shadow-soft">
                    <ICheck size={18} className="mt-0.5 shrink-0 text-sage" /> {n}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-charcoal/60">Standard Karnataka practice; your advisor confirms the exact list for your property.</p>
            </Reveal>
          </div>
          <aside className="lg:sticky lg:top-[88px] lg:self-start">
            <div className="rounded-[22px] bg-white p-6 shadow-lift md:p-7">
              <ServiceEnquiry service={s.slug} submitLabel={s.slug === "home-loan" ? "Check availability" : s.slug === "interiors" ? "Get my 15% off quote" : undefined} />
            </div>
          </aside>
        </div>
      </section>

      {/* 4. help desk */}
      <section className="band-navy py-12 pb-28 md:py-14">
        <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-5 lg:grid-cols-[0.7fr_2fr] md:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Help and support</p>
            <h2 className="mt-2 font-serif text-[28px] leading-tight md:text-[32px]">Questions? Ask the help desk</h2>
          </div>
          <HelpDeskLinks />
        </div>
      </section>
    </>
  );
}

/** Interiors: two ways to get the 15% off service. */
function InteriorOptions() {
  return (
    <section className="band-navy py-12 md:py-16">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Two ways to start</p>
        <h2 className="mt-2 font-serif text-[28px] leading-tight md:text-[36px]">Design it yourself, or tell us what you need</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Link href="/3d-maker" className="group relative overflow-hidden rounded-[24px] bg-white p-7 text-charcoal shadow-lift transition hover:-translate-y-1 md:p-9">
            <span className="grid size-12 place-items-center rounded-2xl bg-terracotta text-white">
              <ICube size={24} />
            </span>
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-terracotta">Option 1</p>
            <h3 className="mt-1 font-serif text-[28px] leading-tight">Make with PropGuroo 3D maker</h3>
            <p className="mt-2 max-w-[420px] text-[15px] leading-relaxed text-charcoal/70">Pick a room, a style, wall colours, flooring and add-ons, and watch your room change in 3D. Send it to us and a designer turns it into your plan.</p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-terracotta">
              Open the 3D maker <IArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
          <a href="#enquiry" className="group relative overflow-hidden rounded-[24px] bg-sand-soft p-7 text-charcoal shadow-lift transition hover:-translate-y-1 md:p-9">
            <span className="grid size-12 place-items-center rounded-2xl bg-charcoal text-limewash">
              <ICheck size={24} />
            </span>
            <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-terracotta">Option 2</p>
            <h3 className="mt-1 font-serif text-[28px] leading-tight">Fill the enquiry form</h3>
            <p className="mt-2 max-w-[420px] text-[15px] leading-relaxed text-charcoal/70">Tell us your home, the rooms and a rough budget. Your advisor calls back with studios and a quote with your 15% off.</p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-terracotta">
              Go to the form <IArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </span>
          </a>
        </div>
        <p className="mt-5 text-[13px] text-charcoal/60">15% off applies to homes bought through PropGuroo, on the interior studio&apos;s quote. Your advisor confirms the final price before work starts.</p>
      </div>
    </section>
  );
}

/** Home loan: lender labels (showcase only) and the facilitator promise. */
function Lenders() {
  return (
    <section className="band-white py-12 md:py-14">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <h2 className="font-serif text-[28px] leading-tight md:text-[32px]">One enquiry, many lenders</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-charcoal/75">We check which lenders will fund the home you want, compare rates and fees, and handle the paperwork until the money reaches the builder.</p>
            <ul className="mt-5 space-y-2 text-[15px]">
              {["Lender availability checked for your property", "Eligibility worked out before you apply", "Documents collected and followed up for you"].map((x) => (
                <li key={x} className="flex items-start gap-2.5">
                  <ICheck size={18} className="mt-0.5 shrink-0 text-sage" /> {x}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LENDERS.map((l) => (
                <li key={l.name} className="grid h-[72px] place-items-center rounded-2xl bg-limewash px-3 text-center ring-1 ring-charcoal/5">
                  <span className="font-semibold leading-tight tracking-tight" style={{ color: l.color, fontSize: l.name.length > 14 ? 13.5 : 16 }}>
                    {l.name}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] text-charcoal/55">Lender names are shown for illustration. PropGuroo is a loan facilitator, not a lender; loans are subject to each lender&apos;s approval.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
