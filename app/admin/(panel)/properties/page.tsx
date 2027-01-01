import Image from "next/image";
import Link from "next/link";
import { PropertyImage } from "@/components/ui/primitives";
import { Title } from "@/components/admin/ui";
import { PROJECTS } from "@/lib/data";
import { LINKS, type LinkKind } from "@/lib/media";
import { listMedia } from "@/lib/server/media";
import { requireStaff } from "@/lib/server/staff";

export default async function Properties() {
  await requireStaff("admin");
  const of = await listMedia();
  return (
    <>
      <Title sub="Choose a property to add its photos, video and 360 tour">Properties</Title>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PROJECTS.map((p) => {
          const m = of(p.slug);
          const extra = (Object.keys(LINKS) as LinkKind[]).filter((k) => m.links[k]).map((k) => LINKS[k].tab);
          return (
            <li key={p.slug}>
              <Link href={`/admin/properties/${p.slug}`} prefetch={false} className="block h-full overflow-hidden rounded-2xl bg-white hover:ring-1 hover:ring-charcoal/30">
                <span className="relative block aspect-[16/9]">
                  {m.photos[0] ? <Image src={m.photos[0]} alt="" fill sizes="400px" className="object-cover" /> : <PropertyImage src={p.image} alt="" sizes="400px" className="opacity-60" />}
                </span>
                <span className="block p-4">
                  <b className="block">{p.name}</b>
                  <span className="block text-sm text-charcoal/65">{p.locality}</span>
                  <span className="mt-2 block text-sm">{m.photos.length ? [`${m.photos.length} photo${m.photos.length > 1 ? "s" : ""}`, ...extra].join(", ") : <span className="text-terracotta-dark">Sample photos, add real ones</span>}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
