import { notFound } from "next/navigation";
import Preview from "@/components/listing/Preview";
import { staffPreview } from "@/lib/server/listings";
import { requireStaff } from "@/lib/server/staff";

export default async function StaffPreview({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaff();
  const { slug } = await params;
  const v = await staffPreview(slug);
  if (!v) notFound();
  return <Preview {...v} back={`/admin/reviews/${slug}`} />;
}
