import type { Metadata } from "next";
import AccountView from "@/components/account/AccountView";

export const metadata: Metadata = { title: "My account" };

/** 18. My account: enquiries, site visits, documents, profile. */
export default function AccountPage() {
  return <AccountView />;
}
