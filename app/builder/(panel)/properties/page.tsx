import Link from "next/link";
import { NewProperty, UnitsLeft } from "@/components/builder/PropertyForms";
import { PropertyImage } from "@/components/ui/primitives";
import { Title, card, outline } from "@/components/admin/ui";
import { unitsLeft } from "@/lib/data";
import { requireBuilder } from "@/lib/server/builders";
import { propertyCost } from "@/lib/server/coins";
import { read } from "@/lib/server/db";
import { myListings, type Mine } from "@/lib/server/listings";

const TONE = { green: "bg-sage-soft text-[#46593b]", red: "bg-terracotta/15 text-terracotta-dark", sand: "bg-sand-soft text-mud", navy: "bg-navy/10 text-navy" };
function badges(m: Mine): [string, string][] {
  const out: [string, string][] = [];
  if (m.live) out.push(["Live", TONE.green]);
  if (m.down_reason) out.push(["Taken down", TONE.red]);
  const change = m.live || m.down_reason;
  if (m.state === "review") out.push([change ? "Changes in review" : "In review", TONE.navy]);
  if (m.state === "returned") out.push([`${m.notes} to fix`, TONE.red]);
  if (m.state === "draft") out.push([change ? "Changes not sent" : "Draft", TONE.sand]);
  return out;
}

export default async function Properties() {
  const b = await requireBuilder();
  const [list, views, price] = await Promise.all([myListings(b), read((d) => ({ ...d.views })), propertyCost(b)]);
  return (
    <>
      <Title sub="Units left changes on the website at once. Everything else is checked by PropGuroo first.">Properties</Title>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <ul className="space-y-4">
          {list.map((m) => (
            <li key={m.slug} className={card}>
              <div className="flex flex-wrap items-start gap-4">
                <span className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-cement-light">{m.cover && <PropertyImage src={m.cover} alt="" sizes="112px" />}</span>
                <div className="min-w-0 flex-1 basis-48">
                  <h2 className="font-serif text-xl [overflow-wrap:anywhere]">{m.name}</h2>
                  <p className="mt-1 flex flex-wrap gap-2">{badges(m).map(([t, tone]) => <span key={t} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{t}</span>)}</p>
                  {m.live && <p className="mt-2 text-sm text-charcoal/70">{unitsLeft(m.live)} units left, {views[m.slug] ?? 0} {views[m.slug] === 1 ? "view" : "views"}, {m.likes} {m.likes === 1 ? "like" : "likes"}, {m.enquiries} {m.enquiries === 1 ? "enquiry" : "enquiries"}</p>}
                  {m.down_reason && <p className="mt-2 text-sm [overflow-wrap:anywhere]">PropGuroo took this off the website: {m.down_reason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link prefetch={false} href={`/builder/properties/${m.slug}`} className={outline}>{m.state === "review" ? "View" : m.state === "returned" ? "Fix and send again" : m.state === "draft" ? "Continue" : "Change"}</Link>
                  {m.live && <a href={`/project/${m.slug}`} target="_blank" rel="noreferrer" className={outline}>On website</a>}
                </div>
              </div>
              {m.live && (
                <ul className="mt-4 divide-y divide-cement-light border-t border-cement-light">
                  {m.live.units.map((u) => <li key={`${u.slug}${u.unitsLeft}`}><UnitsLeft slug={m.slug} unit={u.slug} label={u.label} left={u.unitsLeft} /></li>)}
                </ul>
              )}
            </li>
          ))}
          {!list.length && <li className={`${card} text-sm text-charcoal/70`}>No properties yet. Add your first one here.</li>}
        </ul>
        <NewProperty {...price} />
      </div>
    </>
  );
}
