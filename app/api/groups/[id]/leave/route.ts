import { NextResponse, type NextRequest } from "next/server";
import { write } from "@/lib/server/db";
import { bad, currentUser, unauthorized } from "@/lib/server/auth";

/** A member leaves. The owner deletes the group instead. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const ok = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id) && x.ownerId !== me.id);
    if (!g) return false;
    g.memberIds = g.memberIds.filter((m) => m !== me.id);
    return true;
  });
  return ok ? NextResponse.json({ ok }) : bad("Can't leave this group.");
}
