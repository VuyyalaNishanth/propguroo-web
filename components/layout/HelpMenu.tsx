"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useLead } from "@/components/leads/LeadProvider";
import { IArrowRight, IClose, IHelp, IMail, IPhone } from "@/components/ui/Icons";
import { SITE } from "@/lib/data";

/** Help and support: connects to the PropGuroo help desk by phone, email or a call back. */
export function HelpDeskLinks({ compact = false, onPick }: { compact?: boolean; onPick?: () => void }) {
  const openLead = useLead();
  const row = "flex items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-limewash";
  const icon = "grid size-10 shrink-0 place-items-center rounded-full bg-terracotta/10 text-terracotta";
  return (
    <div className={compact ? "space-y-0.5" : "grid gap-3 sm:grid-cols-3 md:grid-cols-[1fr_1.25fr_1fr]"}>
      <a href={`tel:+91${SITE.phone}`} onClick={onPick} className={`${row} ${compact ? "" : "bg-white shadow-soft"}`}>
        <span className={icon}>
          <IPhone size={18} />
        </span>
        <span>
          <span className="block text-[12.5px] text-charcoal/60">Call the help desk</span>
          <span className="block text-[15.5px] font-semibold tabular-nums">{SITE.phoneDisplay}</span>
        </span>
      </a>
      <a href={`mailto:${SITE.email}`} onClick={onPick} className={`${row} ${compact ? "" : "bg-white shadow-soft"}`}>
        <span className={icon}>
          <IMail size={18} />
        </span>
        <span className="min-w-0">
          <span className="block text-[12.5px] text-charcoal/60">Email us</span>
          <span className={`block font-semibold ${compact ? "truncate text-[15.5px]" : "break-all text-[14.5px]"}`}>{SITE.email}</span>
        </span>
      </a>
      <button
        type="button"
        onClick={() => {
          onPick?.();
          openLead({ kind: "help" });
        }}
        className={`${row} ${compact ? "w-full" : "bg-white shadow-soft"}`}
      >
        <span className={icon}>
          <IHelp size={18} />
        </span>
        <span>
          <span className="block text-[12.5px] text-charcoal/60">Busy right now?</span>
          <span className="block text-[15.5px] font-semibold">Request a call back</span>
        </span>
      </button>
    </div>
  );
}

export default function HelpMenu({ tone }: { tone: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Help and support"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-10 items-center gap-1.5 rounded-full text-[15px] transition-colors max-xl:w-10 max-xl:justify-center xl:px-1 ${tone === "light" ? "text-limewash hover:text-sand" : "text-charcoal hover:text-terracotta"}`}
      >
        <IHelp size={21} />
        <span className="hidden xl:inline">Help</span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[55] bg-charcoal/30 md:hidden" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-label="Help and support"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="band-light z-[60] bg-white p-3 text-charcoal shadow-lift ring-1 ring-charcoal/10 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-[24px] max-md:pb-[calc(16px+env(safe-area-inset-bottom))] md:absolute md:right-0 md:top-full md:mt-2 md:w-[320px] md:rounded-[22px]"
            >
              <div className="flex items-center justify-between px-2 pb-1 pt-1">
                <p className="font-serif text-[19px]">Help desk</p>
                <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-limewash">
                  <IClose size={17} />
                </button>
              </div>
              <p className="px-2 pb-2 text-[13px] text-charcoal/60">Questions about a home, a visit, a loan or your account? We&apos;re here to help.</p>
              <HelpDeskLinks compact onPick={() => setOpen(false)} />
              <Link href="/help" onClick={() => setOpen(false)} className="mt-1 flex items-center justify-between rounded-2xl px-3 py-2.5 text-[14px] font-semibold text-terracotta hover:bg-limewash">
                Help and support page <IArrowRight size={16} />
              </Link>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
