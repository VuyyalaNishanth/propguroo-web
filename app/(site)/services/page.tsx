import type { Metadata } from "next";
import ServicesHub from "@/components/services/ServicesHub";

export const metadata: Metadata = {
  title: "Home buying services in Bangalore: loans, legal checks, registration",
  description: "New homes, resale, plots, home loans, legal checks and registration in Bangalore. One PropGuroo advisor from shortlist to keys.",
};

/** 15. Services hub: ring hero, scroll-drawn journey, promises, chooser. */
export default function ServicesPage() {
  return <ServicesHub />;
}
