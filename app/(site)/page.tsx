import { CardRow, ExpertBanner, Hero, HowItWorks, LocalityMarquee, ServicesGrid, TrustNumbers, WalkthroughBanner } from "@/components/sections/Sections";
import HotDealsWheel from "@/components/sections/HotDealsWheel";
import { SectionHeading } from "@/components/ui/primitives";
import { projectsIn } from "@/lib/data";

/** 1. Welcome — public landing and SEO entry. */
export default function WelcomePage() {
  return (
    <>
      <Hero />
      <TrustNumbers />
      <HotDealsWheel />
      <HowItWorks />
      <WalkthroughBanner />
      <section className="mx-auto mt-20 max-w-[1200px] px-5 md:mt-28 md:px-8">
        <SectionHeading eyebrow="New Launch" title="Just launched in Bangalore" />
        <CardRow projects={projectsIn("new-launch").slice(0, 3)} />
      </section>
      <ServicesGrid />
      <LocalityMarquee />
      <ExpertBanner />
    </>
  );
}
