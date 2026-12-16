export type Group = {
  id: string;
  name: string;
  isOwner: boolean;
  inviteCode: string;
  owner: string;
  members: { id: string; name: string; owner: boolean; me: boolean }[];
  projects: { slug: string; addedBy: string; addedAt: string; canRemove: boolean }[];
  lastMessage: { name: string; text: string; createdAt: string } | null;
  createdAt: string;
};
export type ChatMessage = { id: string; name: string; text: string; project?: string; event?: boolean; createdAt: string; mine: boolean };

export const inviteUrl = (code: string) => `${window.location.origin}/group-buy/join/${code}`;
export const inviteText = (g: { name: string }, code: string) =>
  `Join my Group Buy "${g.name}" on PropGuroo. We can shortlist homes together, chat, and ask our PropGuroo advisor for a group price.\n${inviteUrl(code)}`;
