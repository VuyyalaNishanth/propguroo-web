import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Builder portal", template: "%s | PropGuroo builder portal" }, robots: { index: false, follow: false } };

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
