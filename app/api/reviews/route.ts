import { NextResponse, type NextRequest } from "next/server";
import { newId, read, write } from "@/lib/server/db";
import { bad, body, currentUser, publicName, str, unauthorized } from "@/lib/server/auth";
import { getProject } from "@/lib/data";
import { reviewCoins } from "@/lib/server/coins";

/**
 * Buyer reviews and star ratings for a project. No sample reviews are seeded.
 * DEMO: reviews publish at once. Production needs moderation (and ideally a "visited / bought" badge).
 */
export async function GET(req: NextRequest) {
  const project = req.nextUrl.searchParams.get("project") ?? "";
  if (!getProject(project)) return bad("Unknown project");
  const me = await currentUser(req);
  const list = await read((db) => db.reviews.filter((r) => r.project === project).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  const count = list.length;
  const average = count ? Math.round((list.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
  const breakdown = [5, 4, 3, 2, 1].map((n) => list.filter((r) => r.rating === n).length);
  return NextResponse.json(
    {
      count,
      average,
      breakdown,
      reviews: list.map((r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, createdAt: r.createdAt, edited: !!r.updatedAt, mine: me?.id === r.userId })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/** One review per buyer per project; posting again updates it. */
export async function POST(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const b = await body(req);
  const project = str(b?.project, 120);
  const rating = Number(b?.rating);
  const text = str(b?.text, 1000);
  if (!getProject(project)) return bad("Unknown project");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return bad("Please pick a star rating.");
  if (text.length < 10) return bad("Please write at least a short line (10 characters).");
  const now = new Date().toISOString();
  await write((db) => {
    const existing = db.reviews.find((r) => r.project === project && r.userId === me.id);
    if (existing) Object.assign(existing, { rating, text, name: publicName(me.name), updatedAt: now });
    else db.reviews.push({ id: newId(), project, userId: me.id, name: publicName(me.name), rating, text, createdAt: now });
  });
  await reviewCoins(me.phone, project, true);
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const project = req.nextUrl.searchParams.get("project") ?? "";
  await write((db) => {
    db.reviews = db.reviews.filter((r) => !(r.project === project && r.userId === me.id));
  });
  await reviewCoins(me.phone, project, false);
  return NextResponse.json({ ok: true });
}
