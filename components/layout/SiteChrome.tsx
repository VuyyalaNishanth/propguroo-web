"use client";

import { usePathname } from "next/navigation";
import Splash from "@/components/brand/Splash";
import SmoothScroll from "./SmoothScroll";

/** Intro animation and smooth scrolling for the public site. The staff panel (/admin) opens without them. */
export default function SiteChrome() {
  if (usePathname()?.startsWith("/admin")) return null;
  return (
    <>
      <SmoothScroll />
      <Splash />
    </>
  );
}
