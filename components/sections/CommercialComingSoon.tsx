"use client";

import { motion } from "framer-motion";
import CategoryBar from "@/components/property/CategoryBar";
import { LeadForm } from "@/components/leads/LeadProvider";

export default function CommercialComingSoon() {
  const blocks = [
    { x: 40, w: 60, h: 120, d: 0 },
    { x: 110, w: 80, h: 180, d: 0.15 },
    { x: 200, w: 56, h: 90, d: 0.3 },
    { x: 266, w: 70, h: 150, d: 0.45 },
  ];
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-10 md:px-8">
      <CategoryBar active="commercial" />
      <div className="mt-12 grid items-center gap-12 md:grid-cols-2">
        <div>
          <span className="rounded-full bg-cement-light px-3 py-1 text-xs font-semibold">Coming soon</span>
          <h1 className="mt-4 font-serif text-[40px] leading-tight md:text-[54px]">Commercial property is coming soon</h1>
          <p className="mt-4 max-w-md text-[17px] text-charcoal/75">Offices, retail shops and commercial plots, with the same buyer-only advice. Leave your number and we&apos;ll tell you as soon as listings go live.</p>
          <div className="mt-8 max-w-md rounded-[20px] bg-white p-6 shadow-soft">
            <LeadForm kind="commercial-notify" inline />
          </div>
        </div>
        <svg viewBox="0 0 380 260" className="w-full" role="img" aria-label="Animated illustration of commercial buildings rising">
          <motion.circle cx="300" cy="70" r="34" fill="#D8C3A5" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.8, type: "spring" }} />
          {blocks.map((b, i) => (
            <motion.g key={i} initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: b.d, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
              <rect x={b.x} y={230 - b.h} width={b.w} height={b.h} rx="3" fill={i % 2 ? "#7A5C43" : "#8E8C87"} />
              {Array.from({ length: Math.floor(b.h / 22) }).map((_, r) => (
                <motion.rect key={r} x={b.x + 8} y={240 - b.h + r * 22} width={b.w - 16} height="8" rx="1" fill="#F5F2EC" initial={{ opacity: 0.2 }} animate={{ opacity: [0.2, 0.9, 0.2] }} transition={{ duration: 3, delay: r * 0.2 + i * 0.3, repeat: Infinity }} />
              ))}
            </motion.g>
          ))}
          <rect x="0" y="230" width="380" height="6" rx="3" fill="#2B2A28" />
        </svg>
      </div>
    </div>
  );
}
