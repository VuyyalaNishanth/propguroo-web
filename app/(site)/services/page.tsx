import type { Metadata } from "next";
import ServicesHub from "@/components/services/ServicesHub";

export const metadata: Metadata = { title: "Services", description: "New purchase, resale, plots, home loans, legal checks and interiors — one PropGuroo expert from shortlist to keys." };

/** 15. Services hub: ring hero, scroll-drawn journey, promises, chooser. */
export default function ServicesPage() {
  return <ServicesHub />;
}
