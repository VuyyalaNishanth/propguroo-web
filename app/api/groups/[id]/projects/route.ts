import { NextResponse, type NextRequest } from "next/server";
import { newId, write } from "@/lib/server/db";
import { bad, body, currentUser, publicName, str, unauthorized } from "@/lib/server/auth";
import { getProject } from "@/lib/data";

type Ctx = { params: Promise<{ id: string }> };

/** Any member can share a project into the group. A note is posted in the chat. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const slug = str((await body(req))?.slug, 120);
  const p = getProject(slug);
  if (!p) return bad("Unknown project");
  const res = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id));
    if (!g) return "missing";
    if (g.projects.some((x) => x.slug === slug)) return "exists";
    if (g.projects.length >= 50) return "full";
    const now = new Date().toISOString();
    g.projects.unshift({ slug, addedBy: me.id, addedAt: now });
    db.messages.push({ id: newId(), groupId: g.id, userId: me.id, name: publicName(me.name), text: `shared ${p.name}`, project: slug, createdAt: now, event: true });
    return "ok";
  });
  if (res === "missing") return bad("Group not found", 404);
  if (res === "full") return bad("This group already has 50 projects.");
  return NextResponse.json({ ok: true, duplicate: res === "exists" });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const { id } = await params;
  const slug = req.nextUrl.searchParams.get("slug") ?? "";
  const ok = await write((db) => {
    const g = db.groups.find((x) => x.id === id && x.memberIds.includes(me.id));
    const item = g?.projects.find((x) => x.slug === slug);
    // whoever shared it, or the owner, can remove it
    if (!g || !item || (item.addedBy !== me.id && g.ownerId !== me.id)) return false;
    g.projects = g.projects.filter((x) => x.slug !== slug);
    return true;
  });
  return ok ? NextResponse.json({ ok }) : bad("Can't remove this project.", 403);
}
