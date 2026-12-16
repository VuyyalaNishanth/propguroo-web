import type { Metadata } from "next";
import HomeTop, { Recommended } from "@/components/home/HomeTop";
import { ExpertBanner, HotDealsStrip, LocalityTiles, NewLaunchSpotlight, ServicesGrid, WalkPicks } from "@/components/sections/Sections";

export const metadata: Metadata = { title: "Home" };

/** 4. Home — greeting, categories, Hot Deals first, then personalised picks. */
export default function HomePage() {
  return (
    <>
      <HomeTop />
      <HotDealsStrip carousel limit={6} />
      <Recommended />
      <NewLaunchSpotlight />
      <LocalityTiles />
      <WalkPicks />
      <ServicesGrid />
      <ExpertBanner />
    </>
  );
}
