import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { read, write } from "@/lib/server/db";
import { VISITOR_COOKIE, bad, body, str } from "@/lib/server/auth";
import { getProject } from "@/lib/data";

/** View counts for every project. Counts start at 0 and only grow from real page views. */
export async function GET() {
  const views = await read((db) => ({ ...db.views }));
  return NextResponse.json({ views }, { headers: { "Cache-Control": "no-store" } });
}

/** Count a project page view: once per visitor (anonymous cookie) per project per day. */
export async function POST(req: NextRequest) {
  const slug = str((await body(req))?.slug, 120);
  if (!getProject(slug)) return bad("Unknown project");
  if (/bot|crawl|spider|preview/i.test(req.headers.get("user-agent") ?? "")) return NextResponse.json({ counted: false });
  let vid = req.cookies.get(VISITOR_COOKIE)?.value;
  const fresh = !vid;
  if (!vid) vid = crypto.randomBytes(16).toString("base64url");
  const today = new Date().toISOString().slice(0, 10);
  const key = `${vid}:${slug}`;
  const { counted, total } = await write((db) => {
    if (db.viewSeen[key] === today) return { counted: false, total: db.views[slug] ?? 0 };
    db.viewSeen[key] = today;
    db.views[slug] = (db.views[slug] ?? 0) + 1;
    return { counted: true, total: db.views[slug] };
  });
  const res = NextResponse.json({ counted, total });
  if (fresh) res.cookies.set(VISITOR_COOKIE, vid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
