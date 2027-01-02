"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";

export type NavItems = [href: string, label: string][];

/** Left on desktop, across the top on tablet, along the bottom on a phone. */
export default function Nav({ name, sub, items, logout }: { name: string; sub: string; items: NavItems; logout: () => Promise<void> }) {
  const path = usePathname();
  // The first page of each panel is also the start of every other address in it.
  const on = (href: string) => (href === "/admin" || href === "/builder" ? path === href : path.startsWith(href));
  return (
    <>
      <header className="flex flex-col bg-navy px-5 py-4 text-limewash lg:sticky lg:top-0 lg:h-dvh lg:w-56 lg:shrink-0 lg:px-3 lg:py-6 lg:[@media(max-height:860px)]:py-3 lg:[@media(max-height:680px)]:py-2">
        <div className="flex items-center justify-between lg:block lg:px-3">
          <div>
            <Logo tone="light" size="sm" scan={false} />
            <p className="mt-1 text-xs text-limewash/70">{sub}</p>
          </div>
          <div className="flex items-center gap-4 lg:hidden">
            <span className="text-sm">{name}</span>
            <form action={logout}><button className="min-h-11 text-sm underline">Log out</button></form>
          </div>
        </div>
        <nav aria-label="Menu" className="mt-4 hidden flex-wrap gap-1 sm:flex lg:mt-6 lg:min-h-0 lg:flex-1 lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:[scrollbar-width:thin] lg:[@media(max-height:860px)]:mt-3 lg:[@media(max-height:680px)]:mt-2 lg:[@media(max-height:860px)]:gap-0">
          {items.map(([href, label]) => (
            <Link key={href} href={href} prefetch={false} aria-current={on(href) ? "page" : undefined} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold lg:[@media(max-height:860px)]:py-1.5 lg:[@media(max-height:680px)]:py-1 ${on(href) ? "bg-limewash text-navy" : "text-limewash/85 hover:bg-white/10"}`}>{label}</Link>
          ))}
        </nav>
        <div className="mt-2 hidden shrink-0 items-center justify-between gap-2 border-t border-white/15 px-4 pt-2 lg:flex">
          <p className="min-w-0 truncate text-sm font-semibold" title={name}>{name}</p>
          <form action={logout} className="shrink-0"><button className="rounded-lg border border-limewash/40 px-3 py-1.5 text-xs font-semibold hover:bg-white/10">Log out</button></form>
        </div>
      </header>
      <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 z-20 no-scrollbar flex overflow-x-auto border-t border-cement-light bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {items.map(([href, label]) => (
          <Link key={href} href={href} prefetch={false} aria-current={on(href) ? "page" : undefined} className={`flex min-h-14 min-w-[5.2rem] flex-1 items-center justify-center text-[11px] font-semibold ${on(href) ? "text-terracotta-dark" : "text-charcoal/70"}`}>{label}</Link>
        ))}
      </nav>
    </>
  );
}
