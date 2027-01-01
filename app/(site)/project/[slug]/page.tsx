import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProjectView from "@/components/project/ProjectView";
import { PROJECTS, getProject, priceRange } from "@/lib/data";
import { withMedia } from "@/lib/server/media";

// Built per visit, because staff can change the photos at any time.
export const dynamic = "force-dynamic";
// Any other address is a real 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}
const load = cache(async (slug: string) => {
  const p = getProject(slug);
  return p ? withMedia(p) : null;
});

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).slug);
  if (!found) return {};
  const { p } = found;
  return { title: `${p.name}, ${p.locality}, Bangalore`, description: p.summary, openGraph: { images: p.image.startsWith("/") ? [p.image] : [] } };
}

/** 8. Project detail. */
export default async function ProjectPage({ params }: Props) {
  const found = await load((await params).slug);
  if (!found) notFound();
  const { p, media } = found;
  const [lo, hi] = priceRange(p);
  // schema.org listing (F16 SEO)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Residence",
    name: p.name,
    description: p.summary,
    address: { "@type": "PostalAddress", addressLocality: `${p.locality}, Bangalore`, addressRegion: "Karnataka", addressCountry: "IN" },
    offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: lo * 100000, highPrice: hi * 100000 },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProjectView p={p} media={media} />
    </>
  );
}
