import type { Metadata } from "next";
import Link from "next/link";
import InteriorMaker from "@/components/services/InteriorMaker";

export const metadata: Metadata = {
  title: "PropGuroo 3D maker: design your interiors",
  description: "Pick a room, style, wall colour, flooring and add-ons and see it in 3D. Send it to the PropGuroo interiors team and get 15% off as a PropGuroo buyer.",
};

/** Interiors option 1: the 3D maker. */
export default function MakerPage() {
  return (
    <section className="band-cream pb-28 pt-8 md:pb-16 md:pt-10">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-charcoal/60">
          <Link href="/services" className="hover:text-terracotta">
            Services
          </Link>{" "}
          /{" "}
          <Link href="/services/interiors" className="hover:text-terracotta">
            Interiors
          </Link>{" "}
          / <span className="text-charcoal">3D maker</span>
        </nav>
        <h1 className="font-serif text-[36px] leading-tight md:text-[48px]">
          Make it with the PropGuroo <span className="italic text-terracotta">3D maker</span>
        </h1>
        <p className="mb-8 mt-3 max-w-[620px] text-[16.5px] text-charcoal/75">Choose a room and dress it up. When you like it, send it to our interiors team for a quote with your flat 15% off.</p>
        <InteriorMaker />
      </div>
    </section>
  );
}
