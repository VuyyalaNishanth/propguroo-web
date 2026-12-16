import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Manrope } from "next/font/google";
import SmoothScroll from "@/components/layout/SmoothScroll";
import Splash from "@/components/brand/Splash";
import { LeadProvider } from "@/components/leads/LeadProvider";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// Wordmark face: closest open geometric sans to the logo lettering until the vector logo arrives.
const brand = Manrope({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-brand" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "PropGuroo Realty — Buy smarter. Walk in before you visit.", template: "%s · PropGuroo Realty" },
  description:
    "Verified new launches and ready homes from Karnataka's top builders, with Hot Deals up to 10% below market and a 3D walkthrough of every featured home. Bangalore pilot.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#F5F2EC" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${inter.variable} ${brand.variable}`}>
      <body className="min-h-dvh bg-limewash">
        <SmoothScroll />
        <Splash />
        <LeadProvider>{children}</LeadProvider>
      </body>
    </html>
  );
}
