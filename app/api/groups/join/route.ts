import { NextResponse, type NextRequest } from "next/server";
import { newId, read, write } from "@/lib/server/db";
import { bad, body, currentUser, publicName, str, unauthorized } from "@/lib/server/auth";
import { MAX_MEMBERS } from "@/lib/server/groups";

/** Invite preview: group name, who invited you, how many are in it. No login needed. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const me = await currentUser(req);
  const g = await read((db) => {
    const x = db.groups.find((y) => y.inviteCode === code);
    if (!x) return null;
    return { id: x.id, name: x.name, owner: publicName(db.users.find((u) => u.id === x.ownerId)?.name ?? "A friend"), members: x.memberIds.length, projects: x.projects.length, joined: !!me && x.memberIds.includes(me.id) };
  });
  if (!g) return bad("This invite link has expired or is wrong.", 404);
  return NextResponse.json({ group: g });
}

export async function POST(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const code = str((await body(req))?.code, 40);
  const res = await write((db) => {
    const g = db.groups.find((y) => y.inviteCode === code);
    if (!g) return { error: "This invite link has expired or is wrong." };
    if (g.memberIds.includes(me.id)) return { id: g.id };
    if (g.memberIds.length >= MAX_MEMBERS) return { error: `This group is full (${MAX_MEMBERS} members).` };
    g.memberIds.push(me.id);
    db.messages.push({ id: newId(), groupId: g.id, userId: me.id, name: publicName(me.name), text: "joined the group", createdAt: new Date().toISOString(), event: true });
    return { id: g.id };
  });
  if ("error" in res) return bad(res.error!);
  return NextResponse.json({ ok: true, id: res.id });
}
