"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ISearch } from "@/components/ui/Icons";

export const TYPES = [
  { value: "", label: "Any type" },
  { value: "flat-2", label: "Flat, 2 BHK" },
  { value: "flat-3", label: "Flat, 3 BHK" },
  { value: "flat-4", label: "Flat, 4 BHK" },
  { value: "villa", label: "Villa or duplex" },
  { value: "plot", label: "Plot" },
];
export const BUDGETS = [
  { value: "", label: "Any budget" },
  { value: "0-100", label: "Under ₹1 Cr" },
  { value: "100-200", label: "₹1 Cr – ₹2 Cr" },
  { value: "200-500", label: "₹2 Cr – ₹5 Cr" },
  { value: "500-1000", label: "₹5 Cr – ₹10 Cr" },
  { value: "1000-99999", label: "₹10 Cr +" },
];

/** One text box + "Search homes". Searches project name, area, builder, type and BHK (see `q` in lib/filter). */
export default function SearchBar({ defaults }: { defaults?: { q?: string }; compact?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(defaults?.q ?? "");

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const text = q.trim();
    router.push(text ? `/search?${new URLSearchParams({ q: text })}` : "/search");
  };

  return (
    <motion.form
      onSubmit={go}
      role="search"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-center gap-2 rounded-2xl bg-limewash/95 p-2 shadow-lift backdrop-blur"
    >
      <label className="flex min-w-0 flex-1 items-center gap-3 pl-3 text-charcoal/50">
        <ISearch size={18} />
        <span className="sr-only">Search homes</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by area, project or type, e.g. 3 BHK Whitefield"
          className="h-12 w-full min-w-0 bg-transparent text-[15px] text-charcoal outline-none placeholder:text-charcoal/45"
        />
      </label>
      <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-terracotta px-4 text-[15px] font-semibold text-white transition hover:bg-terracotta-dark active:scale-[0.98] md:px-6">
        <ISearch size={18} className="md:hidden" />
        <span className="max-md:sr-only">Search homes</span>
      </button>
    </motion.form>
  );
}
