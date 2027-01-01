import { notFound } from "next/navigation";
import Preview from "@/components/listing/Preview";
import { requireBuilder } from "@/lib/server/builders";
import { builderPreview } from "@/lib/server/listings";

export default async function BuilderPreview({ params }: { params: Promise<{ slug: string }> }) {
  const b = await requireBuilder();
  const { slug } = await params;
  const v = await builderPreview(b, slug);
  if (!v) notFound();
  return <Preview {...v} back={`/builder/properties/${slug}`} />;
}
