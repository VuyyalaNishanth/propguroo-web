import { CardRow, ExpertBanner, Hero, HowItWorks, LocalityMarquee, ServicesGrid, TrustNumbers, WalkthroughBanner } from "@/components/sections/Sections";
import HotDealsWheel from "@/components/sections/HotDealsWheel";
import GroupBuyTeaser from "@/components/groupbuy/GroupBuyTeaser";
import { Band, SectionHeading } from "@/components/ui/primitives";
import { projectsIn } from "@/lib/data";

/** 1. Welcome — public landing and SEO entry.
 *  Sections alternate background tones as you scroll (cream / navy / white / sand). */
export default function WelcomePage() {
  return (
    <>
      <Hero />
      <Band tone="sand" bleed className="py-6 md:py-7">
        <TrustNumbers />
      </Band>
      <div className="band-cream">
        <HotDealsWheel />
      </div>
      <Band tone="navy" bleed>
        <HowItWorks />
      </Band>
      <Band tone="white" bleed>
        <WalkthroughBanner />
      </Band>
      <Band tone="sand">
        <SectionHeading eyebrow="New Launch" title="New launches in Bangalore" />
        <CardRow projects={projectsIn("new-launch").slice(0, 3)} />
      </Band>
      <div className="band-cream">
        <ServicesGrid />
      </div>
      <Band tone="navy" bleed className="py-12 md:py-16">
        <GroupBuyTeaser />
      </Band>
      <Band tone="sand" bleed className="py-4 md:py-5">
        <LocalityMarquee />
      </Band>
      <Band tone="cream" bleed className="pb-24 md:pb-14">
        <ExpertBanner />
      </Band>
    </>
  );
}
