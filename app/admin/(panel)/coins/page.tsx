import crypto from "node:crypto";
import Link from "next/link";
import CoinHistory from "@/components/admin/CoinHistory";
import { AmountsForm, CorrectionForm } from "@/components/admin/CoinForms";
import { Title, card, td, th } from "@/components/admin/ui";
import { allCoins, amounts, companyMovements } from "@/lib/server/coins";
import { requireStaff } from "@/lib/server/staff";
import { pageNo } from "@/lib/server/time";

export default async function Coins({ searchParams }: { searchParams: Promise<{ builder?: string; page?: string }> }) {
  await requireStaff("admin");
  const s = await searchParams;
  const page = pageNo(s.page);
  const [list, now] = await Promise.all([allCoins(), amounts()]);
  const open = list.find((c) => c.id === s.builder);
  const history = open && (await companyMovements(open.id, page));
  return (
    <>
      <Title sub="What every builder earned and spent">Builder coins</Title>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <section className="overflow-x-auto rounded-2xl bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-cement-light"><tr><th className={th}>Builder</th><th className={`${th} !text-right`}>Balance</th><th className={`${th} !text-right`}>Received</th><th className={`${th} !text-right`}>Spent</th></tr></thead>
              <tbody className="divide-y divide-cement-light">
                {list.map((c) => (
                  <tr key={c.id} className={c.id === open?.id ? "bg-limewash" : ""}>
                    <td className={`${td} [overflow-wrap:anywhere]`}><Link prefetch={false} scroll={false} href={`/admin/coins?builder=${c.id}`} className="font-semibold underline hover:text-terracotta-dark">{c.name}</Link>{!c.active && <span className="text-charcoal/65">, closed</span>}</td>
                    <td className={`${td} text-right font-semibold tabular`}>{c.balance.toLocaleString("en-IN")}</td>
                    <td className={`${td} text-right tabular`}>{c.earned.toLocaleString("en-IN")}</td>
                    <td className={`${td} text-right tabular`}>{c.spent.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {!list.length && <tr><td colSpan={4} className={`${td} text-charcoal/70`}>No builders yet.</td></tr>}
              </tbody>
            </table>
          </section>
          {open && history && <section className={card}><h2 className="mb-1 font-serif text-xl [overflow-wrap:anywhere]">History of {open.name}</h2><CoinHistory {...history} page={page} href={`/admin/coins?builder=${open.id}&`} /></section>}
          {!open && !!list.length && <p className="text-sm text-charcoal/70">Choose a builder to see every movement.</p>}
        </div>
        <div className="space-y-5">
          <CorrectionForm id={crypto.randomUUID()} builders={list.filter((c) => c.active).map((c) => ({ id: c.id, name: c.name }))} chosen={open?.active ? open.id : ""} />
          <AmountsForm now={now} />
        </div>
      </div>
    </>
  );
}
