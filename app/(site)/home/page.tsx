import type { Metadata } from "next";
import HomeTop, { Recommended } from "@/components/home/HomeTop";
import { ExpertBanner, HotDealsStrip, LocalityTiles, NewLaunchSpotlight, ServicesGrid, WalkPicks } from "@/components/sections/Sections";
import GroupBuyTeaser from "@/components/groupbuy/GroupBuyTeaser";
import { getProject } from "@/lib/data";
import { Band } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Home" };

/** 4. Home — greeting, categories, Hot Deals first, then personalised picks. Bands alternate tones. */
export default function HomePage() {
  return (
    <>
      <HomeTop />
      <Band tone="cream" bleed className="pt-4 md:pt-6">
        <HotDealsStrip carousel limit={6} />
      </Band>
      <Band tone="white" bleed>
        <Recommended />
      </Band>
      {/* the spotlight shows this one property, which admin may have taken down */}
      {getProject("ochre-heights") && (
        <Band tone="navy" bleed>
          <NewLaunchSpotlight />
        </Band>
      )}
      <Band tone="sand" bleed>
        <LocalityTiles />
      </Band>
      <Band tone="cream" bleed>
        <WalkPicks />
      </Band>
      <div className="band-white">
        <ServicesGrid />
      </div>
      <Band tone="navy" bleed className="py-12 md:py-16">
        <GroupBuyTeaser />
      </Band>
      <Band tone="cream" bleed className="pb-24 md:pb-14">
        <ExpertBanner />
      </Band>
    </>
  );
}
