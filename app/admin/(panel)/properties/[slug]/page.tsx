import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkForm, Photos } from "@/components/admin/MediaForms";
import { Title, card, outline } from "@/components/admin/ui";
import { getProject } from "@/lib/data";
import { LINKS, type LinkKind } from "@/lib/media";
import { propertyMedia } from "@/lib/server/media";
import { requireStaff } from "@/lib/server/staff";

export default async function PropertyMediaPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaff("admin");
  const p = getProject((await params).slug);
  if (!p) notFound();
  const m = await propertyMedia(p.slug);
  return (
    <>
      <Link href="/admin/properties" prefetch={false} className="mb-2 inline-block text-sm underline">All properties</Link>
      <Title sub={`${p.locality}. Changes show on the website straight away.`} right={<a href={`/project/${p.slug}`} target="_blank" rel="noreferrer" className={outline}>View on website</a>}>{p.name}</Title>
      <Photos slug={p.slug} photos={m.photos} />
      <section className={`${card} mt-5`}>
        <h2 className="font-serif text-xl">Video and 360 tour</h2>
        <p className="mt-1 text-sm text-charcoal/70">{m.photos.length ? "All optional. Buyers see a tab only for what you add." : "Add at least one photo first."}</p>
        {!!m.photos.length && (
          <div className="mt-5 grid items-start gap-6 lg:grid-cols-3">
            {(Object.keys(LINKS) as LinkKind[]).map((k) => <LinkForm key={`${k}${m.links[k] ?? ""}`} slug={p.slug} kind={k} link={m.links[k] ?? ""} embed={m.embeds[k]} />)}
          </div>
        )}
      </section>
    </>
  );
}
