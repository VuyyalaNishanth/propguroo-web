import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PhotoWalk from "@/components/walk/PhotoWalk";
import { PROJECTS, getProject } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return PROJECTS.flatMap((p) => p.units.filter((u) => u.rooms?.length).map((u) => ({ slug: p.slug, unit: u.slug })));
}

type Props = { params: Promise<{ slug: string; unit: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return p ? { title: `Walk through ${p.name}` } : {};
}

/** 10. Walkthrough, full screen. */
export default async function WalkPage({ params }: Props) {
  const { slug, unit } = await params;
  const p = getProject(slug);
  const u = p?.units.find((x) => x.slug === unit);
  if (!p || !u?.rooms?.length) notFound();
  return <PhotoWalk rooms={u.rooms} projectName={p.name} projectSlug={p.slug} unitSlug={u.slug} unitLabel={u.label} />;
}
