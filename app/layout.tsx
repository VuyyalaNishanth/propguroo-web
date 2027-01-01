import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Manrope } from "next/font/google";
import LiveListings from "@/components/layout/LiveListings";
import SiteChrome from "@/components/layout/SiteChrome";
import { LeadProvider } from "@/components/leads/LeadProvider";
import { liveListings } from "@/lib/data";
import "./globals.css";

// Built per visit, because a builder's listing can go live or be taken down at any time.
export const dynamic = "force-dynamic";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// Wordmark face: closest open geometric sans to the logo lettering until the vector logo arrives.
const brand = Manrope({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-brand" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Buy flats, villas & plots in Bangalore | PropGuroo Realty", template: "%s | PropGuroo Realty" },
  description:
    "Buy RERA-registered flats, villas and plots in Bangalore with an advisor who works only for you. Ready homes 5–10% below market. Our fee is paid by the builder.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#F5F2EC" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${inter.variable} ${brand.variable}`}>
      <body className="min-h-dvh bg-limewash">
        <LiveListings live={liveListings()}>
          <SiteChrome />
          <LeadProvider>{children}</LeadProvider>
        </LiveListings>
      </body>
    </html>
  );
}
