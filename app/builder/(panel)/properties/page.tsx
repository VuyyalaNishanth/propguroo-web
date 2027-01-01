import { PropertyImage } from "@/components/ui/primitives";
import { Title, card, td, th } from "@/components/admin/ui";
import { getProject, unitsLeft } from "@/lib/data";
import { requireBuilder } from "@/lib/server/builders";
import { read } from "@/lib/server/db";
import { covers } from "@/lib/server/media";
import { builderProperties } from "@/lib/server/registrations";

export default async function Properties() {
  const b = await requireBuilder();
  const [rows, cover, views] = await Promise.all([builderProperties(b), covers(), read((d) => ({ ...d.views }))]);
  const list = rows.flatMap((r) => {
    const p = getProject(r.project);
    return p ? [{ p, enquiries: r.enquiries }] : [];
  });
  return (
    <>
      <Title sub="Your properties on PropGuroo">Properties</Title>
      {list.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-cement-light"><th className={th}>Property</th><th className={th}>Status</th>{["Units left", "Views", "Enquiries"].map((h) => <th key={h} className={`${th} !text-right`}>{h}</th>)}</tr></thead>
            <tbody>
              {list.map(({ p, enquiries }) => (
                <tr key={p.slug} className="border-b border-cement-light last:border-0">
                  <td className={td}><a href={`/project/${p.slug}`} target="_blank" rel="noreferrer" className="flex min-w-48 items-center gap-3 font-semibold hover:text-terracotta-dark"><span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg"><PropertyImage src={cover[p.slug] ?? p.image} alt="" sizes="64px" /></span>{p.name}</a></td>
                  <td className={td}><span className="rounded-full bg-sage-soft px-2.5 py-1 text-xs font-semibold text-[#46593b]">Live</span></td>
                  {[unitsLeft(p), views[p.slug] ?? 0, enquiries].map((n, i) => <td key={i} className={`${td} text-right tabular`}>{n}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className={`${card} text-sm text-charcoal/70`}>No properties are linked to your company yet. Please ask your PropGuroo contact.</p>}
    </>
  );
}
