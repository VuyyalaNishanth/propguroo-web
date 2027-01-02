"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Band, Eyebrow, btn } from "@/components/ui/primitives";
import PropertyCard from "@/components/property/PropertyCard";
import GroupList from "@/components/groupbuy/GroupList";
import { IArrowRight, IClock, IHeart, IUsers } from "@/components/ui/Icons";
import { PROJECTS, getProject } from "@/lib/data";
import { endSession } from "@/lib/api";
import { store, useStore } from "@/lib/store";

const KIND: Record<string, string> = {
  "site-visit": "Site visit",
  expert: "Talk to an advisor",
  callback: "Callback",
  whatsapp: "WhatsApp chat",
  service: "Service request",
  "commercial-notify": "Commercial alert",
};

/** Horizontal row of property cards (wishlist, recently viewed). */
function CardRail({ slugs }: { slugs: string[] }) {
  const list = slugs.map((s) => PROJECTS.find((p) => p.slug === s)).filter(Boolean) as typeof PROJECTS;
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 md:-mx-8 md:scroll-px-8 md:px-8">
      {list.map((p) => (
        <div key={p.slug} className="w-[80%] shrink-0 snap-start sm:w-[45%] lg:w-[31.5%]">
          <PropertyCard p={p} />
        </div>
      ))}
    </div>
  );
}

function Empty({ icon, title, text, href, cta }: { icon: React.ReactNode; title: string; text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sand-soft text-terracotta">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-charcoal">{title}</p>
        <p className="text-sm text-charcoal/65">{text}</p>
      </div>
      <Link href={href} className={btn.primary + " h-10 px-5 text-sm"}>
        {cta}
      </Link>
    </div>
  );
}

export default function AccountView() {
  const user = useStore((s) => s.user);
  const enquiries = useStore((s) => s.enquiries);
  const saved = useStore((s) => s.saved);
  const recent = useStore((s) => s.recent);
  const router = useRouter();

  if (!user)
    return (
      <Band tone="navy" className="py-20 md:py-28" inner="max-w-[560px] text-center">
        <h1 className="font-serif text-[38px]">My account</h1>
        <p className="mt-3 text-charcoal/75">Log in to see your wishlist, Group Buy groups, site visits and enquiries.</p>
        <Link href="/login?next=/account" className={`${btn.primary} mt-8`}>
          Log in
        </Link>
      </Band>
    );

  const visits = enquiries.filter((e) => e.kind === "site-visit");
  const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
  const jump = [
    { href: "#wishlist", label: "Wishlist", n: saved.length },
    { href: "#recent", label: "Recently viewed", n: recent.length },
    { href: "#groups", label: "Group Buy", n: null },
    { href: "#visits", label: "Site visits", n: visits.length },
  ];

  return (
    <>
      {/* header */}
      <Band tone="navy" className="py-8 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>My account</Eyebrow>
            <h1 className="font-serif text-[36px] leading-tight md:text-[44px]">Hello, {user.name.split(" ")[0]}</h1>
            <p className="mt-1 text-charcoal/70">
              {user.email} · +91 {user.phone.slice(0, 5)} {user.phone.slice(5)} · WhatsApp updates {user.whatsapp ? "on" : "off"}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await endSession();
              store.logout();
              router.push("/");
            }}
            className="inline-flex h-10 items-center rounded-full border border-limewash/40 px-5 text-sm font-semibold text-limewash transition hover:bg-limewash hover:text-navy"
          >
            Log out
          </button>
        </div>
        <nav aria-label="Account sections" className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
          {jump.map((j) => (
            <a key={j.href} href={j.href} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-limewash/10 px-4 text-sm font-medium text-limewash ring-1 ring-limewash/15 transition hover:bg-limewash/20">
              {j.label}
              {j.n !== null && <span className="rounded-full bg-gold px-1.5 text-[11px] font-semibold text-white tabular">{j.n}</span>}
            </a>
          ))}
        </nav>
      </Band>

      {/* wishlist */}
      <Band tone="cream" id="wishlist" className="scroll-mt-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Your wishlist</Eyebrow>
            <h2 className="font-serif text-[28px] leading-tight md:text-[32px]">Homes you liked</h2>
          </div>
          {saved.length > 0 && (
            <Link href="/saved" className="group inline-flex items-center gap-1 border-b border-terracotta pb-0.5 text-sm font-medium">
              See all {saved.length} <IArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>
        {saved.length ? (
          <CardRail slugs={[...saved].reverse()} />
        ) : (
          <Empty icon={<IHeart size={22} />} title="Nothing liked yet" text="Tap the heart on any home and it shows up here." href="/hot-deals" cta="Browse Hot Deals" />
        )}
      </Band>

      {/* recently viewed */}
      <Band tone="white" id="recent" className="scroll-mt-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Recently viewed</Eyebrow>
            <h2 className="font-serif text-[28px] leading-tight md:text-[32px]">Pick up where you left off</h2>
          </div>
          {recent.length > 0 && (
            <button type="button" onClick={() => store.clearRecent()} className="text-sm font-medium text-charcoal/60 hover:text-terracotta">
              Clear history
            </button>
          )}
        </div>
        {recent.length ? (
          <CardRail slugs={recent} />
        ) : (
          <Empty icon={<IClock size={22} />} title="No projects viewed yet" text="Projects you open on this device are listed here." href="/new-launch" cta="See new launches" />
        )}
      </Band>

      {/* group buy */}
      <Band tone="navy" id="groups" className="scroll-mt-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Group Buy</Eyebrow>
            <h2 className="font-serif text-[28px] leading-tight md:text-[32px]">Shortlist together. Negotiate as one.</h2>
            <p className="mt-1 max-w-[560px] text-[15px] text-charcoal/70">Make a shared collection, invite family, friends or colleagues, and chat about the homes you add.</p>
          </div>
          <Link href="/group-buy" className="group inline-flex items-center gap-1 border-b border-gold pb-0.5 text-sm font-medium">
            <IUsers size={16} /> How Group Buy works <IArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <GroupList />
      </Band>

      {/* visits + enquiries */}
      <Band tone="sand" id="visits" className="scroll-mt-16 pb-28 md:pb-14" inner="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 font-serif text-[26px]">Site visits</h2>
          {visits.length ? (
            <ul className="space-y-3">
              {visits.map((v) => (
                <motion.li key={v.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
                  <div>
                    <p className="font-semibold">{getProject(v.project ?? "")?.name ?? "Project to be suggested by your advisor"}</p>
                    <p className="text-sm text-charcoal/70">{fmt(v.when)} · Advisor: [assigned after confirmation]</p>
                  </div>
                  <span className="rounded-full bg-sand-soft px-3 py-1 text-xs font-semibold text-mud">Awaiting confirmation</span>
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[var(--radius-card)] bg-white p-5 text-charcoal/70 shadow-soft">No visits booked yet.</p>
          )}
        </section>
        <section>
          <h2 className="mb-4 font-serif text-[26px]">Enquiries</h2>
          {enquiries.length ? (
            <ul className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
              {enquiries.map((e, i) => (
                <li key={e.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${i ? "border-t border-charcoal/8" : ""}`}>
                  <div>
                    <p className="font-medium">
                      {KIND[e.kind] ?? e.kind}
                      {e.project ? ` · ${getProject(e.project)?.name}` : ""}
                    </p>
                    <p className="text-xs text-charcoal/60">{fmt(e.createdAt)}</p>
                  </div>
                  <span className="rounded-full bg-cement-light px-3 py-1 text-xs font-semibold">{e.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[var(--radius-card)] bg-white p-5 text-charcoal/70 shadow-soft">No enquiries yet.</p>
          )}
          <h2 className="mb-3 mt-8 font-serif text-[22px]">Documents</h2>
          <p className="rounded-[var(--radius-card)] bg-white/60 p-4 text-sm text-charcoal/70">KYC and loan document uploads open once secure storage is connected.</p>
        </section>
      </Band>
    </>
  );
}
