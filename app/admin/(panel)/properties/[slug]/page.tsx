import Link from "next/link";
import { notFound } from "next/navigation";
import { History, OnSite } from "@/components/admin/ReviewForms";
import { LinkForm, Photos } from "@/components/admin/MediaForms";
import { Title, card, outline } from "@/components/admin/ui";
import { getProject, knownProject } from "@/lib/data";
import { LINKS, type LinkKind } from "@/lib/media";
import { reviewOf } from "@/lib/server/listings";
import { propertyMedia } from "@/lib/server/media";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

export default async function PropertyMediaPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaff("admin");
  const { slug } = await params;
  const p = getProject(slug);
  const r = await reviewOf(slug);
  const history = <History rows={(r?.history ?? []).map((h) => ({ id: h.id, at: fmt(h.at), result: h.result, by: h.by, notes: Object.values(h.notes) }))} />;
  if (!p) {
    if (!r?.down_reason) notFound();
    return (
      <>
        <Link href="/admin/properties" prefetch={false} className="mb-2 inline-block text-sm underline">All properties</Link>
        <Title sub="Not on the website">{knownProject(slug)?.name ?? slug}</Title>
        <OnSite slug={slug} reason={r.down_reason} />
        {history}
      </>
    );
  }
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
      <OnSite slug={p.slug} />
      {history}
    </>
  );
}
