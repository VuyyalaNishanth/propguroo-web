import type { Metadata } from "next";
import CommercialComingSoon from "@/components/sections/CommercialComingSoon";

export const metadata: Metadata = { title: "Commercial property in Bangalore: coming soon" };

/** 6. Commercial, Coming soon — notify-me becomes a lead tagged Commercial. */
export default function CommercialPage() {
  return <CommercialComingSoon />;
}
