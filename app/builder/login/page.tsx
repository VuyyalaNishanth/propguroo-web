import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { builderLoginAction } from "@/app/builder/actions";
import CodeLogin from "@/components/admin/StaffLogin";
import { Logo } from "@/components/brand/Logo";
import { currentBuilder } from "@/lib/server/builders";

export const metadata: Metadata = { title: "Builder login" };

export default async function BuilderLogin() {
  if (await currentBuilder()) redirect("/builder");
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <Logo size="sm" scan={false} />
        <CodeLogin title="Builder login" kind="builder" home="/builder/login" action={builderLoginAction} />
      </div>
    </main>
  );
}
