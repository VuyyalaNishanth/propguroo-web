import { NextResponse, type NextRequest } from "next/server";
import { newCode, read, write } from "@/lib/server/db";
import { bad, body, currentUser, str, unauthorized } from "@/lib/server/auth";
import { groupView } from "@/lib/server/groups";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const group = await read((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id));
    return g ? groupView(db, g, me.id) : null;
  });
  if (!group) return bad("Group not found", 404);
  return NextResponse.json({ group }, { headers: { "Cache-Control": "no-store" } });
}

/** Owner: rename, or reset the invite link. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const b = await body(req);
  const name = str(b?.name, 60);
  const ok = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.ownerId === me.id);
    if (!g) return false;
    if (name.length >= 2) g.name = name;
    if (b?.resetInvite === true) g.inviteCode = newCode();
    return true;
  });
  return ok ? NextResponse.json({ ok }) : bad("Only the group owner can do that.", 403);
}

/** Owner deletes the group (and its chat). */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const ok = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.ownerId === me.id);
    if (!g) return false;
    db.groups = db.groups.filter((x) => x.id !== id);
    db.messages = db.messages.filter((m) => m.groupId !== id);
    return true;
  });
  return ok ? NextResponse.json({ ok }) : bad("Only the group owner can delete it.", 403);
}
