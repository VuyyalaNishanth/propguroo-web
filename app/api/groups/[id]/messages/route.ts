import { NextResponse, type NextRequest } from "next/server";
import { newId, read, write } from "@/lib/server/db";
import { bad, body, currentUser, publicName, str, unauthorized } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Group chat. The client polls with ?after=<iso> every few seconds.
 * Production: move to websockets / a hosted realtime service, and add reporting + moderation.
 */
export async function GET(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const after = req.nextUrl.searchParams.get("after") ?? "";
  const out = await read((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id));
    if (!g) return null;
    return db.messages
      .filter((m) => m.groupId === id && m.createdAt > after)
      .slice(-200)
      .map((m) => ({ id: m.id, name: m.name, text: m.text, project: m.project, event: m.event, createdAt: m.createdAt, mine: m.userId === me.id }));
  });
  if (!out) return bad("Group not found", 404);
  return NextResponse.json({ messages: out }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const text = str((await body(req))?.text, 1000);
  if (!text) return bad("Type a message.");
  const msg = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id));
    if (!g) return null;
    const m = { id: newId(), groupId: id, userId: me.id, name: publicName(me.name), text, createdAt: new Date().toISOString() };
    db.messages.push(m);
    if (db.messages.length > 20000) db.messages.splice(0, db.messages.length - 20000);
    return m;
  });
  if (!msg) return bad("Group not found", 404);
  return NextResponse.json({ message: { id: msg.id, name: msg.name, text: msg.text, createdAt: msg.createdAt, mine: true } }, { status: 201 });
}
