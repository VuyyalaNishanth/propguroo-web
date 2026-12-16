"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CardRow } from "@/components/sections/Sections";
import { btn } from "@/components/ui/primitives";
import { IHeart } from "@/components/ui/Icons";
import { PROJECTS } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function SavedHomes() {
  const saved = useStore((s) => s.saved);
  const list = PROJECTS.filter((p) => saved.includes(p.slug));
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-12 md:px-8">
      <h1 className="font-serif text-[40px] leading-tight md:text-[52px]">Saved homes</h1>
      <p className="mt-2 text-charcoal/70">Price-drop alerts for saved homes switch on once your account is connected.</p>
      <div className="mt-8">
        {list.length ? (
          <CardRow key={saved.join()} projects={list} />
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[20px] border border-dashed border-cement px-6 py-20 text-center">
            <motion.span className="mx-auto grid size-14 place-items-center rounded-full bg-sand-soft text-terracotta" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
              <IHeart size={26} />
            </motion.span>
            <h2 className="mt-5 font-serif text-2xl">No saved homes yet</h2>
            <p className="mt-2 text-charcoal/70">Tap the heart on any home to keep it here.</p>
            <Link href="/hot-deals" className={`${btn.primary} mt-7`}>
              Browse Hot Deals
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
