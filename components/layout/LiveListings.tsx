"use client";

import { showListings, type Live } from "@/lib/data";

/** Gives the browser the same list of properties the server used, before any other component reads it. */
export default function LiveListings({ live, children }: { live: Live; children: React.ReactNode }) {
  if (typeof window !== "undefined") showListings(live);
  return children;
}
