import CoinHistory from "@/components/admin/CoinHistory";
import { Title, card } from "@/components/admin/ui";
import { BADGES, RULES, coins, signed, type Rule } from "@/lib/coins";
import { requireBuilder } from "@/lib/server/builders";
import { builderCoins } from "@/lib/server/coins";
import { pageNo } from "@/lib/server/time";

export default async function Coins({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const b = await requireBuilder();
  const page = pageNo((await searchParams).page);
  const c = await builderCoins(b, page);
  return (
    <>
      <Title sub="Shared by everyone in your company. Coins have no cash value and cannot be passed on.">Coins</Title>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <section className="rounded-2xl bg-navy p-5 text-limewash">
            <h2 className="text-sm text-limewash/75">Your balance</h2>
            <p className="font-serif text-[40px] leading-tight tabular">{coins(c.balance)}</p>
            {c.amount.property > 0 && <p className="mt-1 text-sm text-limewash/85">{c.balance >= c.amount.property ? `Enough to add ${Math.floor(c.balance / c.amount.property).toLocaleString("en-IN")} more ${Math.floor(c.balance / c.amount.property) === 1 ? "property" : "properties"}.` : "Not enough to add a property. Please ask PropGuroo for more coins."}</p>}
          </section>
          <section className={card}>
            <h2 className="mb-1 font-serif text-xl">History</h2>
            <CoinHistory rows={c.rows} more={c.more} page={page} href="/builder/coins?" />
          </section>
        </div>
        <div className="space-y-5">
          <section className={card}>
            <h2 className="mb-1 font-serif text-xl">How coins move</h2>
            <ul className="divide-y divide-cement-light text-sm">
              {(Object.keys(RULES) as Rule[]).filter((k) => c.amount[k]).map((k) => (
                <li key={k} className="flex items-start justify-between gap-4 py-3">
                  <div><p>{RULES[k].label}</p><p className="text-charcoal/65">{RULES[k].note}</p></div>
                  <p className="shrink-0 font-semibold tabular">{signed(RULES[k].spend ? -c.amount[k] : c.amount[k])}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-charcoal/65">Each buyer counts once per property for each of these.</p>
          </section>
          <section className={card}>
            <h2 className="mb-3 font-serif text-xl">Badges</h2>
            <ul className="grid grid-cols-2 gap-3 text-sm">
              {BADGES.map((x) => {
                const has = Math.min(c.done[x.of], x.need);
                const won = has === x.need;
                return (
                  <li key={x.name} className={`rounded-xl p-3 ${won ? "bg-sage-soft" : "border border-dashed border-charcoal/30"}`}>
                    <p className="font-semibold">{x.name}</p>
                    <p className="text-charcoal/70">{won ? "Earned" : x.how}</p>
                    {!won && x.need > 1 && <p className="text-charcoal/70 tabular">{has} of {x.need} so far</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
