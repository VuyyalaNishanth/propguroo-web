import { NextResponse, type NextRequest } from "next/server";
import { newCode, newId, read, write } from "@/lib/server/db";
import { bad, body, currentUser, str, unauthorized } from "@/lib/server/auth";
import { groupView } from "@/lib/server/groups";
import { getProject } from "@/lib/data";

/** Group Buy collections I belong to. */
export async function GET(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const groups = await read((db) => db.groups.filter((g) => g.memberIds.includes(me.id)).map((g) => groupView(db, g, me.id)));
  return NextResponse.json({ groups }, { headers: { "Cache-Control": "no-store" } });
}

/** Create a collection. Optional first project. */
export async function POST(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const b = await body(req);
  const name = str(b?.name, 60);
  const first = str(b?.project, 120);
  if (name.length < 2) return bad("Give your group a name.");
  const group = await write((db) => {
    if (db.groups.filter((g) => g.ownerId === me.id).length >= 20) return null;
    const now = new Date().toISOString();
    const g = { id: newId(), name, ownerId: me.id, inviteCode: newCode(), memberIds: [me.id], projects: first && getProject(first) ? [{ slug: first, addedBy: me.id, addedAt: now }] : [], createdAt: now };
    db.groups.push(g);
    return groupView(db, g, me.id);
  });
  if (!group) return bad("You can own up to 20 groups.");
  return NextResponse.json({ group }, { status: 201 });
}
