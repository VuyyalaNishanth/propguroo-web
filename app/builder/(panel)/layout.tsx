import { builderLogoutAction } from "@/app/builder/actions";
import Nav, { type NavItems } from "@/components/admin/Nav";
import { requireBuilder } from "@/lib/server/builders";

const ITEMS: NavItems = [["/builder", "Enquiries"], ["/builder/properties", "Properties"], ["/builder/visits", "Visits"], ["/builder/reports", "Reports"], ["/builder/coins", "Coins"]];

export default async function BuilderPanel({ children }: { children: React.ReactNode }) {
  const b = await requireBuilder();
  return (
    <div className="min-h-dvh lg:flex">
      <Nav name={b.company} sub="Builder portal" items={b.role === "owner" ? [...ITEMS, ["/builder/team", "Team"]] : ITEMS} logout={builderLogoutAction} />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pb-10 lg:px-8">{children}</main>
    </div>
  );
}
