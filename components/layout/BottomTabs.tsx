"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ICalendar, IHeart, IHome, ISearch, IUser } from "@/components/ui/Icons";
import { useStore } from "@/lib/store";

/** Mobile bottom tab bar (PRD layout spec): Home, Explore, Saved, Visits, Account. */
export default function BottomTabs() {
  const pathname = usePathname();
  const savedCount = useStore((s) => s.saved.length);
  const tabs = [
    { href: "/home", label: "Home", Icon: IHome, match: ["/home", "/"] },
    { href: "/search", label: "Explore", Icon: ISearch, match: ["/search", "/new-launch", "/hot-deals", "/plots", "/flats", "/villas", "/high-rises", "/project"] },
    { href: "/saved", label: "Saved", Icon: IHeart, match: ["/saved"] },
    { href: "/account#visits", label: "Visits", Icon: ICalendar, match: [] as string[] },
    { href: "/account", label: "Account", Icon: IUser, match: ["/account", "/login"] },
  ];
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/10 bg-limewash/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, Icon, match }) => {
          const active = match.some((m) => (m === "/" ? pathname === "/" : pathname.startsWith(m)));
          return (
            <li key={label}>
              <Link href={href} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? "text-terracotta" : "text-charcoal/70"}`}>
                {active && <motion.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-terracotta" />}
                <span className="relative">
                  <Icon size={21} />
                  {label === "Saved" && savedCount > 0 && <span className="absolute -right-2 -top-1 grid size-4 place-items-center rounded-full bg-terracotta text-[9px] text-white">{savedCount}</span>}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
