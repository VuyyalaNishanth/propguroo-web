import type { Metadata } from "next";
import { CardRow } from "@/components/sections/Sections";
import { PROJECTS } from "@/lib/data";
import BuildersStory from "@/components/builders/BuildersStory";

export const metadata: Metadata = { title: "Builders" };

/** 11. Builders directory (P1). Builder profiles fill in as the BDM onboards each builder. */
export default function BuildersPage() {
  return (
    <>
      <BuildersStory />
      <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-14 md:px-8 md:pt-20">
        <h2 className="mb-6 font-serif text-[28px]">All live projects</h2>
        <CardRow projects={PROJECTS} />
      </div>
    </>
  );
}
