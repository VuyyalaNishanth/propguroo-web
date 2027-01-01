"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions";

const ADMIN = [["/admin", "Dashboard"], ["/admin/leads", "Leads"], ["/admin/pipeline", "Pipeline"], ["/admin/reports", "Reports"], ["/admin/properties", "Properties"], ["/admin/upload", "Upload"], ["/admin/team", "Team"], ["/admin/exports", "Exports"], ["/admin/keys", "API keys"]];
const BDM = [["/admin/today", "Today"], ["/admin/pipeline", "Pipeline"], ["/admin/leads", "Leads"]];

/** Left on desktop, across the top on tablet, along the bottom on a phone. */
export default function Nav({ name, role }: { name: string; role: "admin" | "bdm" }) {
  const path = usePathname();
  const items = role === "admin" ? ADMIN : BDM;
  const on = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  return (
    <>
      <header className="flex flex-col bg-navy px-5 py-4 text-limewash lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:shrink-0 lg:px-3 lg:py-6">
        <div className="flex items-center justify-between lg:block lg:px-3">
          <div>
            <Logo tone="light" size="sm" scan={false} />
            <p className="mt-1 text-xs text-limewash/70">{role === "admin" ? "Admin" : "BDM CRM"}</p>
          </div>
          <div className="flex items-center gap-4 lg:hidden">
            <span className="text-sm">{name}</span>
            <form action={logoutAction}><button className="min-h-11 text-sm underline">Log out</button></form>
          </div>
        </div>
        <nav aria-label="Staff" className="mt-4 hidden flex-wrap gap-1 sm:flex lg:mt-6 lg:flex-col lg:flex-nowrap">
          {items.map(([href, label]) => (
            <Link key={href} href={href} prefetch={false} aria-current={on(href) ? "page" : undefined} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${on(href) ? "bg-limewash text-navy" : "text-limewash/85 hover:bg-white/10"}`}>{label}</Link>
          ))}
        </nav>
        <div className="mt-auto hidden px-4 text-sm lg:block">
          <p className="font-semibold">{name}</p>
          <form action={logoutAction}><button className="mt-1 text-xs text-limewash/70 underline">Log out</button></form>
        </div>
      </header>
      <nav aria-label="Staff" className="fixed inset-x-0 bottom-0 z-20 no-scrollbar flex overflow-x-auto border-t border-cement-light bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {items.map(([href, label]) => (
          <Link key={href} href={href} prefetch={false} aria-current={on(href) ? "page" : undefined} className={`flex min-h-14 min-w-[5.2rem] flex-1 items-center justify-center text-[11px] font-semibold ${on(href) ? "text-terracotta-dark" : "text-charcoal/70"}`}>{label}</Link>
        ))}
      </nav>
    </>
  );
}
