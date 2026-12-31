import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Staff", template: "%s | PropGuroo staff" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
