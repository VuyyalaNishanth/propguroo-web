import type { Metadata } from "next";
import SavedHomes from "@/components/account/SavedHomes";

export const metadata: Metadata = { title: "Saved homes" };

/** 17. Saved homes (wishlist). */
export default function SavedPage() {
  return <SavedHomes />;
}
