"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { CategoryIcon, IChevronDown } from "@/components/ui/Icons";
import Image from "next/image";
import PlotsAerial from "@/components/property/PlotsAerial";
import { CATEGORIES } from "@/lib/data";
import { useStore } from "@/lib/store";
import { useLead } from "@/components/leads/LeadProvider";
import LocationToggle from "./LocationToggle";
import HelpMenu from "./HelpMenu";

const EXPLORE = CATEGORIES.filter((c) => !["new-launch", "hot-deals"].includes(c.slug));

/** picture for each Explore option (same as each page's header) */
const EXPLORE_IMG: Record<string, string> = {
  flats: "/images/cement-park.jpg",
  villas: "/images/villa-terrace.jpg",
  "high-rises": "/images/highrise.jpg",
};
const EXPLORE_NOTE: Record<string, string> = {
  plots: "Approved layouts only",
  flats: "2 to 4 BHK apartments",
  villas: "With private gardens",
  "high-rises": "Skyline views",
  commercial: "Offices and shops",
};

/** pages whose header band is a photo: keep in step with HEADER_BG in app/(site)/[category]/page.tsx */
const PHOTO_HEADER_PAGES = ["/new-launch", "/hot-deals", "/plots", "/flats", "/villas", "/high-rises"];

export default function Header() {
  const pathname = usePathname();
  const user = useStore((s) => s.user);
  const openLead = useLead();
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [pastBand, setPastBand] = useState(false);
  const [explore, setExplore] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 8);
    setPastHero(y > window.innerHeight - 140);
    setPastBand(y > 300);
  });
  // the header floats transparently over the homepage hero video, and over category pages that open with a photo
  // (see HEADER_BG in app/(site)/[category]/page.tsx), until you scroll past them
  const clear = (pathname === "/" && !pastHero) || (PHOTO_HEADER_PAGES.includes(pathname) && !pastBand);
  const ink = clear ? "text-limewash hover:text-sand" : "text-charcoal hover:text-terracotta";

  const link = (href: string, label: string) => {
    const active = pathname === href || pathname.startsWith(href + "/");
    return (
      <Link href={href} className={`relative py-2 text-[15px] transition-colors ${active ? "text-terracotta" : ink}`}>
        {label}
        {active && <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded bg-terracotta" />}
      </Link>
    );
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-[background,box-shadow] duration-300 ${
        clear ? (scrolled ? "bg-charcoal/45 backdrop-blur-md" : "bg-transparent") : scrolled ? "bg-limewash/85 shadow-[0_1px_0_rgb(43_42_40/0.08)] backdrop-blur-md" : "bg-limewash"
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-3 px-4 md:gap-5 md:px-8">
        <Link href="/" aria-label="PropGuroo home" className="flex shrink-0" data-splash-target data-tone={clear ? "light" : "dark"}>
          <Logo size="sm" tone={clear ? "light" : "dark"} />
        </Link>
        <LocationToggle tone={clear ? "light" : "dark"} />

        <nav className="mx-auto hidden items-center gap-5 lg:flex xl:gap-7" aria-label="Main">
          {link("/new-launch", "New Launch")}
          {link("/hot-deals", "Hot Deals")}
          <div className="relative" onMouseEnter={() => setExplore(true)} onMouseLeave={() => setExplore(false)}>
            <button
              type="button"
              aria-expanded={explore}
              onClick={() => setExplore((v) => !v)}
              className={`flex items-center gap-1 py-2 text-[15px] transition-colors ${EXPLORE.some((c) => pathname === "/" + c.slug) ? "text-terracotta" : ink}`}
            >
              Explore <IChevronDown size={15} />
            </button>
            <AnimatePresence>
              {explore && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-1/2 top-full w-[540px] -translate-x-1/2 pt-3"
                >
                  <div className="grid grid-cols-2 gap-2 rounded-[22px] bg-white p-2.5 shadow-lift ring-1 ring-charcoal/5">
                    {EXPLORE.map((c, i) => (
                      <motion.div key={c.slug} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i, duration: 0.25 }}>
                        <Link
                          href={`/${c.slug}`}
                          onClick={() => setExplore(false)}
                          className={`group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-limewash ${pathname === "/" + c.slug ? "bg-limewash" : ""}`}
                        >
                          <span className="relative h-[60px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-sand-soft">
                            {c.slug === "plots" ? (
                              <PlotsAerial compact className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-110" />
                            ) : EXPLORE_IMG[c.slug] ? (
                              <Image src={EXPLORE_IMG[c.slug]} alt="" fill sizes="84px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                            ) : (
                              <span className="grid size-full place-items-center text-mud/70">
                                <CategoryIcon icon={c.icon} size={22} />
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-[14.5px] font-medium text-charcoal group-hover:text-terracotta">
                              {c.short}
                              {c.comingSoon && <span className="rounded-full bg-sand-soft px-1.5 py-px text-[10px] font-semibold text-mud">Soon</span>}
                            </span>
                            <span className="mt-0.5 block truncate text-[12.5px] text-charcoal/55">{EXPLORE_NOTE[c.slug]}</span>
                          </span>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {link("/group-buy", "Group Buy")}
          {link("/builders", "Builders")}
          {link("/services", "Services")}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:ml-0">
          <HelpMenu tone={clear ? "light" : "dark"} />
          {user ? (
            <Link href="/account" className={`hidden h-10 items-center rounded-full border px-5 text-sm font-medium transition-colors sm:flex ${clear ? "border-white/40 text-limewash hover:border-white" : "border-charcoal/25 hover:border-charcoal"}`}>
              {user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link href="/login" className={`hidden text-[15px] font-medium transition-colors sm:block ${ink}`}>
              Login
            </Link>
          )}
          <button
            type="button"
            onClick={() => openLead({ kind: "expert" })}
            className="h-10 whitespace-nowrap rounded-full bg-terracotta px-4 text-sm font-semibold text-white transition hover:bg-terracotta-dark active:scale-[0.98] max-sm:hidden sm:px-5"
          >
            Talk to an advisor
          </button>
        </div>
      </div>
    </header>
  );
}
