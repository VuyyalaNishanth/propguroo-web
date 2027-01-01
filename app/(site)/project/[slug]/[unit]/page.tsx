import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import UnitActions from "@/components/project/UnitActions";
import { PropertyImage } from "@/components/ui/primitives";
import { ICube } from "@/components/ui/Icons";
import { formatPrice, getProject, saving, sqft } from "@/lib/data";
import { withMedia } from "@/lib/server/media";

// Built per visit, because staff can change the photos at any time.
export const dynamic = "force-dynamic";
// Any other address is stopped in middleware.ts with a real 404.

type Props = { params: Promise<{ slug: string; unit: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, unit } = await params;
  const p = getProject(slug);
  const u = p?.units.find((x) => x.slug === unit);
  return p && u
    ? { title: `${u.label} at ${p.name}, ${p.locality}`, description: `${u.label} at ${p.name}, ${p.locality}, Bangalore: ${u.sqft.toLocaleString("en-IN")} sq ft. Floor plan, price breakdown and site visit with a PropGuroo advisor.` }
    : {};
}

/** 9. Unit detail — one unit type. Charges other than the base price come from the builder's cost sheet. */
export default async function UnitPage({ params }: Props) {
  const { slug, unit } = await params;
  const p = getProject(slug);
  const u = p?.units.find((x) => x.slug === unit);
  if (!p || !u) notFound();
  const { gallery, image } = (await withMedia(p)).p;
  const s = saving(u);
  const rows: [string, string][] = [
    ["Base price", formatPrice(u.priceLakh)],
    ["GST", "[As per builder cost sheet]"],
    ["Registration and stamp duty (estimate)", "[To be confirmed]"],
    ["Car parking", "[As per builder cost sheet]"],
    ["Maintenance deposit", "[As per builder cost sheet]"],
  ];
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-[13px] text-charcoal/60">
        <Link href="/" className="hover:text-terracotta">Home</Link> / <Link href={`/project/${p.slug}`} className="hover:text-terracotta">{p.name}</Link> / <span className="text-charcoal">{u.label}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[20px]">
            <PropertyImage src={u.rooms?.[0]?.image ?? gallery[1] ?? image} alt={`${u.label} at ${p.name}`} sizes="(min-width: 1024px) 640px, 100vw" priority />
            {u.rooms && (
              <Link href={`/project/${p.slug}/${u.slug}/walk`} className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-charcoal/80 px-4 py-2 text-sm font-medium text-white backdrop-blur">
                <ICube size={16} /> Walk in 3D
              </Link>
            )}
          </div>
          <h2 className="mb-4 mt-10 font-serif text-[26px]">Floor plan</h2>
          {u.plan ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
              <Image src={u.plan} alt={`Floor plan of ${u.label}`} fill sizes="(min-width: 1024px) 640px, 100vw" className="object-contain p-3" />
            </div>
          ) : (
            <div className="grid h-64 place-items-center rounded-[var(--radius-card)] border border-dashed border-cement px-6 text-center text-sm text-charcoal/60">
              Ask your PropGuroo advisor for the floor plan.
            </div>
          )}
        </div>
        <div>
          <p className="text-sm text-charcoal/60">{p.name} · {p.locality}</p>
          <h1 className="mt-1 font-serif text-[38px] leading-tight">{u.label}</h1>
          <p className="mt-2 text-charcoal/75">
            {sqft(u.sqft)}
            {u.facing && ` · ${u.facing[0].toUpperCase() + u.facing.slice(1)} facing (Vastu)`}
            {u.floorRange && ` · Floors ${u.floorRange}`} · {u.unitsLeft ? `${u.unitsLeft} left` : "Sold out"}
          </p>
          <p className="mt-5 flex items-baseline gap-3">
            <span className="text-[34px] font-bold tabular">{formatPrice(u.priceLakh)}</span>
            {s && <s className="text-cement tabular">{formatPrice(u.builderPriceLakh!)}</s>}
          </p>
          {s && <p className="mt-2 inline-block rounded-xl bg-sage-soft px-4 py-2 text-sm font-semibold text-sage">You save {formatPrice(s.lakh, { trim: true })} ({s.pct}%)</p>}

          <h2 className="mb-3 mt-8 font-serif text-[22px]">Price breakdown</h2>
          <dl className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
            {rows.map(([k, v], i) => (
              <div key={k} className={`flex justify-between gap-4 px-4 py-3 text-sm ${i ? "border-t border-charcoal/8" : ""}`}>
                <dt className="text-charcoal/75">{k}</dt>
                <dd className={`text-right font-semibold tabular ${v.startsWith("[") ? "text-cement" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
          <UnitActions project={p.slug} unit={u.slug} />
        </div>
      </div>
    </div>
  );
}
