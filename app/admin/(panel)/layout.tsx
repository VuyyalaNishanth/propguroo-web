import Nav from "@/components/admin/Nav";
import { requireStaff } from "@/lib/server/staff";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  return (
    <div className="min-h-dvh lg:flex">
      <Nav name={me.name} role={me.role} />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pb-10 lg:px-8">{children}</main>
    </div>
  );
}
