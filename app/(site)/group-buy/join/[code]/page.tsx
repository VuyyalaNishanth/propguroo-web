import type { Metadata } from "next";
import JoinGroup from "@/components/groupbuy/JoinGroup";

export const metadata: Metadata = { title: "Join a Group Buy", robots: { index: false } };

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinGroup code={code} />;
}
