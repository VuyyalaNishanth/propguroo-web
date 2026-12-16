"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import CategoryBar from "@/components/property/CategoryBar";
import SearchBar from "@/components/property/SearchBar";
import { CardRow } from "@/components/sections/Sections";
import { SectionHeading } from "@/components/ui/primitives";
import { PROJECTS } from "@/lib/data";
import { matches } from "@/lib/filter";
import { useStore } from "@/lib/store";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
export default function HomeTop() {
  const user = useStore((s) => s.user);
  const [hello, setHello] = useState("Welcome");
  useEffect(() => setHello(greeting()), []);
  return (
    <section className="bg-gradient-to-b from-sand-soft to-limewash pb-4 pt-10 md:pt-14">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="font-serif text-[34px] leading-tight md:text-[46px]">
          {hello}
          {user ? `, ${user.name.split(" ")[0]}` : ""}.
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-2 text-charcoal/70">
          Hot Deals first: ready homes below builder price, picked for you.
        </motion.p>
        <div className="mt-6 max-w-[860px]">
          <SearchBar />
        </div>
        <CategoryBar className="mt-6" active="" />
      </div>
    </section>
  );
}

export function Recommended() {
  const prefs = useStore((s) => s.user?.prefs);
  const picks = prefs ? PROJECTS.filter((p) => matches(p, { budget: prefs.budget, kinds: prefs.types, locs: prefs.areas })) : [];
  const list = (picks.length ? picks : PROJECTS.filter((p) => p.status !== "Ready to move")).slice(0, 3);
  return (
    <section className="mx-auto mt-20 max-w-[1200px] px-5 md:px-8">
      <SectionHeading eyebrow={prefs ? "From your answers" : "Popular this week"} title="Recommended for you" />
      <CardRow projects={list} />
    </section>
  );
}
