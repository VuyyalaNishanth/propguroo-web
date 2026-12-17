import type { Db, DbGroup } from "./db";
import { publicName } from "./auth";

export const MAX_MEMBERS = 20;

export function groupView(db: Db, g: DbGroup, meId: string) {
  const name = (id: string) => publicName(db.users.find((u) => u.id === id)?.name ?? "Member");
  const last = [...db.messages].reverse().find((m) => m.groupId === g.id);
  return {
    id: g.id,
    name: g.name,
    isOwner: g.ownerId === meId,
    inviteCode: g.inviteCode,
    owner: name(g.ownerId),
    members: g.memberIds.map((id) => ({ id, name: name(id), owner: id === g.ownerId, me: id === meId })),
    projects: g.projects.map((p) => ({ slug: p.slug, addedBy: name(p.addedBy), addedAt: p.addedAt, canRemove: p.addedBy === meId || g.ownerId === meId })),
    lastMessage: last ? { name: last.name, text: last.text, createdAt: last.createdAt } : null,
    createdAt: g.createdAt,
  };
}
