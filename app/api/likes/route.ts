import { NextResponse, type NextRequest } from "next/server";
import { knownProject, getProject } from "@/lib/data";
import { bad, body, currentUser, unauthorized } from "@/lib/server/auth";
import { setLike } from "@/lib/server/coins";

/** Likes of a logged-in buyer. Safe to repeat. Several at once: what the buyer saved before logging in. */
export async function POST(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return unauthorized();
  const b = await body(req);
  const on = b?.on === true;
  if (!Array.isArray(b?.projects) || b.projects.length > 100) return bad("Invalid request");
  // A like can still be removed after the property has left the website.
  const projects = new Set(b.projects.filter((s): s is string => typeof s === "string" && !!(on ? getProject(s) : knownProject(s))));
  for (const p of projects) await setLike(me.phone, p, on);
  return NextResponse.json({ ok: true });
}
