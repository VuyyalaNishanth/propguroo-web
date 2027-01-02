import Nav, { type NavItems } from "@/components/admin/Nav";
import { logoutAction } from "@/app/admin/actions";
import { requireStaff } from "@/lib/server/staff";

const ADMIN: NavItems = [["/admin", "Dashboard"], ["/admin/leads", "Leads"], ["/admin/pipeline", "Pipeline"], ["/admin/bookings", "Bookings"], ["/admin/reports", "Reports"], ["/admin/reviews", "Reviews"], ["/admin/properties", "Properties"], ["/admin/property-reports", "Property reports"], ["/admin/builders", "Builders"], ["/admin/coins", "Coins"], ["/admin/upload", "Upload"], ["/admin/team", "Team"], ["/admin/exports", "Exports"], ["/admin/keys", "API keys"]];
const BDM: NavItems = [["/admin/today", "Today"], ["/admin/pipeline", "Pipeline"], ["/admin/leads", "Leads"], ["/admin/reviews", "Reviews"]];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  return (
    <div className="min-h-dvh lg:flex">
      <Nav name={me.name} sub={me.role === "admin" ? "Admin" : "BDM CRM"} items={me.role === "admin" ? ADMIN : BDM} logout={logoutAction} />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pb-10 lg:px-8">{children}</main>
    </div>
  );
}
