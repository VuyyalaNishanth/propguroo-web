import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { loginAction } from "@/app/admin/actions";
import CodeLogin from "@/components/admin/StaffLogin";
import { Logo } from "@/components/brand/Logo";
import { currentStaff } from "@/lib/server/staff";

export const metadata: Metadata = { title: "Staff login" };

export default async function StaffLoginPage() {
  if (await currentStaff()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <Logo size="sm" scan={false} />
        <CodeLogin title="Staff login" kind="staff" home="/admin/login" action={loginAction} />
      </div>
    </main>
  );
}
