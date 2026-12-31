import { redirect } from "next/navigation";
import type { Metadata } from "next";
import StaffLogin from "@/components/admin/StaffLogin";
import { Logo } from "@/components/brand/Logo";
import { currentStaff } from "@/lib/server/staff";

export const metadata: Metadata = { title: "Staff login" };

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <Logo size="sm" scan={false} />
        <StaffLogin />
      </div>
    </main>
  );
}
