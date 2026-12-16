import type { Metadata } from "next";
import WelcomeTour from "@/components/auth/WelcomeTour";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomeTourPage() {
  return <WelcomeTour />;
}
