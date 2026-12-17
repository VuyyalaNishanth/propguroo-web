import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ServiceRequest from "@/components/account/ServiceRequest";
import { Reveal } from "@/components/ui/primitives";
import { ICheck } from "@/components/ui/Icons";
import { SERVICES } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = (await params).slug;
  const s = SERVICES.find((x) => x.slug === key);
  return s ? { title: `${s.title} in Bangalore`, description: s.does } : {};
}

/** 15. Service detail: what we do, the steps, documents you need, Request this service. */
export default async function ServicePage({ params }: Props) {
  const key = (await params).slug;
  const s = SERVICES.find((x) => x.slug === key);
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-8 md:px-8 md:pt-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-charcoal/60">
        <Link href="/services" className="hover:text-terracotta">Services</Link> / <span className="text-charcoal">{s.title}</span>
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
        <div>
          <Reveal>
            <h1 className="font-serif text-[40px] leading-tight md:text-[54px]">{s.title}</h1>
            <p className="mt-4 max-w-[600px] text-[18px] leading-relaxed text-charcoal/80">{s.does}</p>
          </Reveal>
          <Reveal className="mt-12">
            <h2 className="mb-6 font-serif text-[26px]">The steps</h2>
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
            <p className="mt-3 text-xs text-cement">Standard Karnataka practice; your advisor confirms the exact list for your property.</p>
          </Reveal>
        </div>
        <aside className="lg:sticky lg:top-[88px] lg:self-start">
          <ServiceRequest service={s.slug} />
        </aside>
      </div>
    </div>
  );
}
