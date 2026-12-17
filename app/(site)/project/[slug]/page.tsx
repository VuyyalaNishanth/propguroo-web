import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectView from "@/components/project/ProjectView";
import { PROJECTS, getProject, priceRange } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return { title: `${p.name}, ${p.locality}, Bangalore`, description: p.summary, openGraph: { images: p.image.startsWith("/") ? [p.image] : [] } };
}

/** 8. Project detail. */
export default async function ProjectPage({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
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
      <ProjectView p={p} />
    </>
  );
}
