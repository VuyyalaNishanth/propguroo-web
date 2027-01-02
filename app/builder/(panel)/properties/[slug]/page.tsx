import Link from "next/link";
import { notFound } from "next/navigation";
import PropertyEditor from "@/components/builder/PropertyEditor";
import { Title, card, outline } from "@/components/admin/ui";
import { LOCALITIES } from "@/lib/data";
import { describe } from "@/lib/listing";
import { requireBuilder } from "@/lib/server/builders";
import { propertyCost } from "@/lib/server/coins";
import { openListing } from "@/lib/server/listings";
import { fmt, isoDay } from "@/lib/server/time";

export default async function EditProperty({ params }: { params: Promise<{ slug: string }> }) {
  const b = await requireBuilder();
  const e = await openListing(b, (await params).slug);
  if (!e) notFound();
  const back = <Link href="/builder/properties" prefetch={false} className="mb-2 inline-block py-1 text-sm underline">All properties</Link>;
  if (e.state === "review")
    return (
      <>
        {back}
        <Title sub={`Sent ${fmt(e.submitted_at)}. It is locked until PropGuroo answers.${e.isLive ? " The approved version stays on the website." : ""}`} right={<Link href={`/builder/preview/${e.slug}`} prefetch={false} className={outline}>Preview as a buyer</Link>}>{e.draft.name}: in review</Title>
        <dl className={`${card} divide-y divide-cement-light text-sm`}>
          {describe(e.draft).filter((x) => x.value).map((x) => <div key={x.key} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]"><dt className="text-charcoal/65">{x.label}</dt><dd className="[overflow-wrap:anywhere]">{x.value}</dd></div>)}
        </dl>
      </>
    );
  return (
    <>
      {back}
      <PropertyEditor key={e.slug} price={e.isLive ? { cost: 0, balance: 0 } : await propertyCost(b, e.slug)} start={e} areas={LOCALITIES.map((l) => l.name)} today={isoDay(new Date())} />
    </>
  );
}
