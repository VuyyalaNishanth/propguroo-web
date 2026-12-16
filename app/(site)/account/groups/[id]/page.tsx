import type { Metadata } from "next";
import GroupView from "@/components/groupbuy/GroupView";

export const metadata: Metadata = { title: "Group Buy", robots: { index: false } };

/** A Group Buy collection: shared homes, members, invite link and chat. */
export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GroupView id={id} />;
}
