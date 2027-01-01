import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Approve, Checklist, Fields, History } from "@/components/admin/ReviewForms";
import { Title, card, outline } from "@/components/admin/ui";
import { CHECKS, describe, photoSrc } from "@/lib/listing";
import { changes, reviewOf } from "@/lib/server/listings";
import { requireStaff } from "@/lib/server/staff";
import { fmt } from "@/lib/server/time";

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const me = await requireStaff();
  const r = await reviewOf((await params).slug);
  // Drafts that were not sent yet belong to the builder only.
  if (!r?.draft || r.state !== "review") notFound();
  const d = r.draft;
  const diff = r.live ? changes(r.live, d) : new Map<string, string>();
  const now = describe(d);
  const gone = r.live ? describe(r.live).filter((x) => x.key.startsWith("units.") && !now.some((y) => y.key === x.key)) : [];
  const fields = [...now.map((x) => ({ ...x, was: diff.get(x.key) })), ...gone.map((x) => ({ ...x, was: "Removed" }))];
  const plans = d.units.filter((u) => u.plan);
  return (
    <>
      <Link href="/admin/reviews" prefetch={false} className="mb-2 inline-block py-1 text-sm underline">All reviews</Link>
      <Title sub={`${r.company ?? "No builder"}. Sent ${fmt(r.submitted_at)}.${r.live ? " The approved version stays on the website meanwhile." : ""}`} right={<Link href={`/admin/preview/${r.slug}`} prefetch={false} className={outline}>Preview as a buyer</Link>}>{d.name}</Title>
      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Fields key={r.rev} slug={r.slug} rev={r.rev} fields={fields} decide={me.role === "admin"} compare={!!r.live} />
          <section className={card}>
            <h2 className="font-serif text-xl">Photos{plans.length > 0 && " and floor plans"}</h2>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {d.photos.map((id, i) => <li key={id}><a href={photoSrc(id)} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-cement-light"><Image src={photoSrc(id)} alt={`Photo ${i + 1}`} fill sizes="260px" className="object-cover" /></a></li>)}
              {plans.map((u) => <li key={u.id}><a href={photoSrc(u.plan)} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-limewash"><Image src={photoSrc(u.plan)} alt={`Floor plan, ${u.label}`} fill sizes="260px" className="object-contain" /></a><p className="mt-1 text-xs">{u.label}</p></li>)}
            </ul>
          </section>
        </div>
        <div className="space-y-5">
          <Checklist slug={r.slug} rev={r.rev} done={Object.fromEntries(Object.entries(r.checks).map(([k, c]) => [k, `${c.by}, ${fmt(c.at)}`]))}>
            {me.role === "admin" && <Approve slug={r.slug} rev={r.rev} ready={Object.keys(CHECKS).every((k) => r.checks[k])} />}
          </Checklist>
          <section className={card}>
            <h2 className="font-serif text-xl">Documents</h2>
            <ul className="mt-2 divide-y divide-cement-light text-sm">{d.docs.map((x) => <li key={x.id} className="[overflow-wrap:anywhere]"><a href={`/admin/documents/${x.id}`} className="block py-3"><b>{x.kind}</b>, <span className="underline">{x.name}</span></a></li>)}</ul>
          </section>
          <History rows={r.history.map((h) => ({ id: h.id, at: fmt(h.at), result: h.result, by: h.by, notes: Object.values(h.notes) }))} />
        </div>
      </div>
    </>
  );
}
