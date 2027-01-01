"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useLead } from "@/components/leads/LeadProvider";
import { CardRow } from "@/components/sections/Sections";
import { Band, PropertyImage, Reveal, SaveButton, SectionHeading, btn, useCountdown } from "@/components/ui/primitives";
import ShareMenu from "@/components/social/ShareMenu";
import ViewCount from "@/components/social/ViewCount";
import ProjectReviews, { RatingSummary, useReviews } from "@/components/social/ProjectReviews";
import { recordView } from "@/lib/api";
import { ICalc, IChevronLeft, IChevronRight, IClose, ICube, IShield, IWhatsApp } from "@/components/ui/Icons";
import { PROJECTS, formatPrice, isHotDeal, leadUnit, priceRange, saving, sqft, unitsLeft, type Project } from "@/lib/data";
import { LINKS, type LinkKind, type PropertyMedia } from "@/lib/media";
import { store, useStore } from "@/lib/store";

/** media is null while a property still has only its built-in photos */
export default function ProjectView({ p, media, preview }: { p: Project; media: PropertyMedia | null; /** shown to a builder or staff before it is live: nothing is counted */ preview?: boolean }) {
  const tabs = (Object.keys(LINKS) as LinkKind[]).filter((k) => media?.links[k]);
  const [tab, setTab] = useState<LinkKind | null>(null);
  const [unitSlug, setUnitSlug] = useState(leadUnit(p).slug);
  const unit = p.units.find((u) => u.slug === unitSlug)!;
  const walkUnit = p.units.find((u) => u.rooms?.length);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const open = useLead();
  const anyDeal = p.units.some(isHotDeal);
  const [lo, hi] = priceRange(p);
  const similar = PROJECTS.filter((x) => x.slug !== p.slug && x.categories.some((c) => p.categories.includes(c))).slice(0, 3);
  const reviews = useReviews(p.slug);
  useEffect(() => {
    if (preview) return;
    recordView(p.slug);
    store.addRecent(p.slug);
  }, [p.slug, preview]);
  const crumbCat = anyDeal ? { href: "/hot-deals", label: "Hot Deals" } : p.categories.includes("new-launch") ? { href: "/new-launch", label: "New Launch" } : { href: `/${p.categories[0]}`, label: "Explore" };

  const facts = [
    { k: "Configurations", v: p.units[0].kind === "plot" ? "Plots" : `${[...new Set(p.units.map((u) => u.bhk))].join(", ")} BHK` },
    { k: "Sizes", v: p.units.length > 1 ? `${Math.min(...p.units.map((u) => u.sqft)).toLocaleString("en-IN")}–${sqft(Math.max(...p.units.map((u) => u.sqft)))}` : sqft(p.units[0].sqft) },
    { k: "Units left", v: `${unitsLeft(p)} of ${p.totalUnits}` },
    { k: "Possession", v: p.possession },
    { k: "Land", v: `${p.landAcres} acres` },
  ];

  return (
    <>
    <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-5 md:px-8 md:pb-14">
      <nav aria-label="Breadcrumb" className="mb-4 text-[13px] text-charcoal/60">
        <Link href="/" className="hover:text-terracotta">Home</Link> / <Link href={crumbCat.href} className="hover:text-terracotta">{crumbCat.label}</Link> /{" "}
        <Link href={`/search?loc=${p.localitySlug}`} className="hover:text-terracotta">{p.locality}</Link> / <span className="text-charcoal">{p.name}</span>
      </nav>

      {tabs.length > 0 && (
        <div role="group" aria-label="Photos and video" className="no-scrollbar -mx-px mb-3 flex gap-2 overflow-x-auto p-px">
          {[null, ...tabs].map((k) => (
            <button key={k ?? "photos"} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition ${tab === k ? "bg-navy text-limewash" : "bg-white text-charcoal ring-1 ring-charcoal/15 hover:ring-charcoal/40"}`}>
              {k ? LINKS[k].tab : "Photos"}
            </button>
          ))}
        </div>
      )}
      {tab && media?.links[tab] ? (
        <iframe key={tab} src={media.links[tab]} title={`${p.name}, ${LINKS[tab].tab}`} allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className="h-[300px] w-full rounded-[20px] bg-charcoal md:h-[440px]" />
      ) : (
      <>
      {/* Gallery */}
      <motion.div initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="grid h-[300px] gap-2 overflow-hidden rounded-[20px] md:h-[440px] md:grid-cols-[2fr_1fr]">
        <button type="button" onClick={() => setLightbox(0)} className="group relative overflow-hidden" aria-label="Open photo gallery">
          <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]">
            <PropertyImage src={p.gallery[0]} alt={p.name} sizes="(min-width: 768px) 760px, 100vw" priority />
          </div>
        </button>
        <div className="hidden grid-rows-2 gap-2 md:grid">
          {[1, 2].map((i) =>
            p.gallery[i] ? (
              <button key={i} type="button" onClick={() => setLightbox(i)} className="group relative overflow-hidden" aria-label={`Open photo ${i + 1}`}>
                <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]">
                  <PropertyImage src={p.gallery[i]} alt="" sizes="380px" />
                </div>
              </button>
            ) : (
              <div key={i} className="bg-cement-light" />
            )
          )}
        </div>
        <div className="pointer-events-none absolute" />
      </motion.div>
      <div className="relative">
        <div className="absolute -top-14 left-4 right-4 flex items-center justify-between">
          {walkUnit ? (
            <Link href={`/project/${p.slug}/${walkUnit.slug}/walk`} className="inline-flex items-center gap-2 rounded-full bg-charcoal/80 px-4 py-2 text-sm font-medium text-white backdrop-blur transition hover:bg-charcoal">
              <ICube size={16} /> Walk in 3D
            </Link>
          ) : media ? (
            <span />
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-charcoal/60 px-4 py-2 text-sm text-white/90 backdrop-blur">
              <ICube size={16} /> 3D walkthrough coming soon
            </span>
          )}
          {p.gallery.length > 1 && (
            <button type="button" onClick={() => setLightbox(0)} className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium shadow">
              + {p.gallery.length} photos
            </button>
          )}
        </div>
      </div>
      </>
      )}

      {/* under the photos: rating, views, share */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <RatingSummary data={reviews.data} />
          <ViewCount slug={p.slug} className="text-sm text-charcoal/60" />
        </div>
        <div className="flex items-center gap-2">
          <SaveButton slug={p.slug} label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-charcoal shadow-soft ring-1 ring-charcoal/10 transition hover:text-terracotta" />
          <ShareMenu p={p} />
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px] lg:gap-8">
        {/* Left column */}
        <div className="min-w-0">
          <Reveal>
            <div className="flex flex-wrap gap-2">
              {anyDeal && <span className="rounded-full bg-sage px-3 py-1 text-xs font-semibold text-white">Hot Deal</span>}
              <span className="rounded-full bg-cement-light px-3 py-1 text-xs font-medium">{p.status}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cement-light px-3 py-1 text-xs font-medium">
                <IShield size={13} /> RERA verified
              </span>
              {p.verifiedAt && <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-[#46593b]">Checked by PropGuroo on {new Date(p.verifiedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" })}</span>}
              {p.approval && <span className="rounded-full bg-cement-light px-3 py-1 text-xs font-medium">{p.approval}</span>}
            </div>
            <h1 className="mt-4 font-serif text-[36px] leading-tight md:text-[44px]">{p.name}</h1>
            <p className="mt-1 text-[15px] text-charcoal/70">
              By {p.builder} · {p.locality}, Bangalore · RERA {p.rera}
            </p>
            <p className="mt-4 max-w-[640px] text-[16px] leading-relaxed">{p.summary}</p>
          </Reveal>

          <Reveal className="mt-7 grid grid-cols-2 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft sm:grid-cols-5">
            {facts.map((f, i) => (
              <div key={f.k} className={`p-4 ${i ? "border-charcoal/8 sm:border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 1 ? "border-l" : ""}`}>
                <p className="text-[11px] text-charcoal/60">{f.k}</p>
                <p className="mt-1 text-[15px] font-semibold leading-snug">{f.v}</p>
              </div>
            ))}
          </Reveal>

          {/* Price list */}
          <Reveal className="mt-9">
            <h2 className="mb-4 font-serif text-[26px]">Price list</h2>
            <div className="overflow-x-auto rounded-[var(--radius-card)] bg-white shadow-soft">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-cement-light text-charcoal/80">
                  <tr>
                    <th className="px-4 py-3 font-medium">Unit type</th>
                    <th className="px-4 py-3 font-medium">Size</th>
                    <th className="px-4 py-3 font-medium">Builder price</th>
                    <th className="px-4 py-3 font-medium">PropGuroo price</th>
                    <th className="px-4 py-3 font-medium">{anyDeal ? "You save" : "Units left"}</th>
                  </tr>
                </thead>
                <tbody>
                  {p.units.map((u) => {
                    const s = saving(u);
                    const on = u.slug === unitSlug;
                    return (
                      <tr key={u.slug} onClick={() => setUnitSlug(u.slug)} className={`cursor-pointer border-t border-charcoal/8 transition-colors ${on ? "bg-sand-soft/70" : "hover:bg-limewash"}`}>
                        <td className="px-4 py-3.5 font-semibold">
                          <Link href={`/project/${p.slug}/${u.slug}`} onClick={(e) => e.stopPropagation()} className="hover:text-terracotta">
                            {u.label}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 tabular">{sqft(u.sqft)}</td>
                        <td className="px-4 py-3.5 tabular">{s ? <s className="text-cement">{formatPrice(u.builderPriceLakh!)}</s> : formatPrice(u.priceLakh)}</td>
                        <td className="px-4 py-3.5 font-semibold tabular">{formatPrice(u.priceLakh)}</td>
                        <td className="px-4 py-3.5 tabular">{anyDeal ? (s ? <span className="font-semibold text-sage">{formatPrice(s.lakh, { trim: true })}</span> : "—") : u.unitsLeft || "Sold out"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-cement">Tap a row to see that unit in the deal box. Prices exclude GST, registration and other charges.</p>
          </Reveal>

          <Reveal className="mt-9">
            <h2 className="mb-4 font-serif text-[26px]">Amenities</h2>
            <ul className="flex flex-wrap gap-2">
              {p.amenities.map((a) => (
                <li key={a} className="rounded-full bg-sand-soft px-4 py-2 text-sm">
                  {a}
                </li>
              ))}
            </ul>
          </Reveal>

          {p.distances.length > 0 && <Reveal className="mt-9">
            <h2 className="mb-4 font-serif text-[26px]">Location</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {p.distances.map((d) => (
                <div key={d.label} className="rounded-[var(--radius-card)] bg-white p-4 shadow-soft">
                  <p className="text-xs text-charcoal/60">{d.label}</p>
                  <p className="mt-1 font-semibold">{d.value}</p>
                </div>
              ))}
            </div>
          </Reveal>}

          <Reveal className="mt-9">
            <h2 className="mb-4 font-serif text-[26px]">Floor plans and documents</h2>
            <DocumentsGate />
          </Reveal>
        </div>

        {/* Sticky deal card */}
        <aside className="lg:sticky lg:top-[88px] lg:self-start">
          <DealCard p={p} unitSlug={unitSlug} range={[lo, hi]} />
        </aside>
      </div>


      {/* Mobile sticky enquiry bar */}
      <div className="fixed inset-x-0 bottom-[60px] z-30 flex items-center gap-3 border-t border-charcoal/10 bg-white/95 px-5 py-3 backdrop-blur md:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-charcoal/60">{unit.label}</p>
          <p className="font-bold tabular">{formatPrice(unit.priceLakh)}</p>
        </div>
        <button type="button" onClick={() => open({ kind: "site-visit", project: p.slug, unit: unit.slug })} className={`${btn.primary} h-11 px-5`}>
          Book a site visit
        </button>
      </div>

      <Lightbox images={p.gallery} index={lightbox} onIndex={setLightbox} name={p.name} />
    </div>

    <Band tone="white" className={similar.length ? "" : "pb-28 md:pb-14"}>
      <ProjectReviews project={p.slug} name={p.name} state={reviews} />
    </Band>

    {similar.length > 0 && (
      <Band tone="navy" className="pb-28 md:pb-14">
        <SectionHeading eyebrow="Keep comparing" title="Similar projects" />
        <CardRow projects={similar} />
      </Band>
    )}
    </>
  );
}

function DealCard({ p, unitSlug, range }: { p: Project; unitSlug: string; range: readonly [number, number] }) {
  const open = useLead();
  const unit = p.units.find((u) => u.slug === unitSlug)!;
  const s = saving(unit);
  const cd = useCountdown(s ? p.hotDealEndsAt : undefined);

  return (
    <div className="rounded-[20px] bg-white p-5 shadow-lift">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-terracotta">{s ? `Hot Deal · ${unit.label}` : unit.label}</p>
      <AnimatePresence mode="wait">
        <motion.div key={unitSlug} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] font-bold tabular">{formatPrice(unit.priceLakh)}</span>
            {s && <s className="text-cement tabular">{formatPrice(unit.builderPriceLakh!)}</s>}
          </p>
          {s ? (
            <p className="mt-3 rounded-xl bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage">
              You save {formatPrice(s.lakh, { trim: true })} ({s.pct}%)
            </p>
          ) : (
            <p className="mt-1 text-sm text-charcoal/70">
              Project range {formatPrice(range[0])} – {formatPrice(range[1])}
            </p>
          )}
        </motion.div>
      </AnimatePresence>

      {s && (
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[
            [cd?.days, "days"],
            [cd?.hrs, "hrs"],
            [cd?.min, "min"],
            [unit.unitsLeft, "left"],
          ].map(([v, l]) => (
            <div key={l as string} className="rounded-xl bg-limewash py-2">
              <p className="text-lg font-semibold tabular">{v === undefined ? "–" : String(v).padStart(2, "0")}</p>
              <p className="text-[10px] text-charcoal/60">{l}</p>
            </div>
          ))}
        </div>
      )}

      <button type="button" onClick={() => open({ kind: "site-visit", project: p.slug, unit: unit.slug })} className={`${btn.primary} mt-4 w-full rounded-xl`}>
        Book a site visit
      </button>
      <button type="button" onClick={() => open({ kind: "expert", project: p.slug, unit: unit.slug })} className={`${btn.outline} mt-2.5 h-11 w-full rounded-xl`}>
        Talk to an advisor
      </button>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <button type="button" onClick={() => open({ kind: "whatsapp", project: p.slug })} className={btn.soft + " px-2"}>
          <IWhatsApp size={16} /> WhatsApp
        </button>
        <SaveButton slug={p.slug} label className={btn.soft + " px-2"} />
        <button type="button" onClick={() => open({ kind: "emi", project: p.slug, unit: unit.slug })} className={btn.soft + " px-2"}>
          <ICalc size={16} /> EMI
        </button>
      </div>
      <div className="mt-3">
        <ShareMenu p={p} variant="link" align="left" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-cement">Your number goes to your PropGuroo advisor, and to the builder only if you agree. It is never sold to other agents.</p>
    </div>
  );
}

function DocumentsGate() {
  const user = useStore((s) => s.user);
  const docs = ["Brochure", "Floor plans", "Master plan", "Approvals"];
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {docs.map((d) => (
        <div key={d} className="flex flex-col justify-between rounded-[var(--radius-card)] border border-charcoal/10 bg-white p-4">
          <p className="font-medium">{d}</p>
          {user ? (
            <p className="mt-4 text-xs text-charcoal/60">Your advisor will share this on WhatsApp</p>
          ) : (
            <Link href="/login" className="mt-4 text-xs font-semibold text-terracotta">
              Login to view →
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}

function Lightbox({ images, index, onIndex, name }: { images: string[]; index: number | null; onIndex: (i: number | null) => void; name: string }) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowRight") onIndex((index + 1) % images.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, images.length, onIndex]);

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div className="fixed inset-0 z-[90] flex items-center justify-center bg-charcoal/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={`${name} photos`}>
          <button type="button" onClick={() => onIndex(null)} className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close">
            <IClose />
          </button>
          <AnimatePresence mode="wait">
            <motion.div key={index} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="relative h-[70vh] w-[92vw] max-w-[1100px]">
              {images[index] === "plot" ? (
                <PropertyImage src="plot" alt={name} sizes="100vw" />
              ) : (
                <Image src={images[index]} alt={`${name}, photo ${index + 1}`} fill sizes="100vw" className="object-contain" />
              )}
            </motion.div>
          </AnimatePresence>
          <button type="button" onClick={() => onIndex((index - 1 + images.length) % images.length)} className="absolute left-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Previous photo">
            <IChevronLeft />
          </button>
          <button type="button" onClick={() => onIndex((index + 1) % images.length)} className="absolute right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Next photo">
            <IChevronRight />
          </button>
          <p className="absolute bottom-6 text-sm text-white/70 tabular">
            {index + 1} / {images.length}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
