import { NextResponse, type NextRequest } from "next/server";
import { ATTR_COOKIE, ATTR_MAX_AGE, UTM_KEYS, parseAttribution, type Attribution } from "@/lib/attribution";
import { getProject } from "@/lib/data";

/** Store UTM tags and channel-partner code (?cp=) for 30 days. The first CP code keeps the credit. */
export function middleware(req: NextRequest) {
  // Property pages are built per visit and start sending before they can say "not found", so unknown addresses stop here.
  const [, section, slug, unit] = req.nextUrl.pathname.split("/");
  if (section === "project" && slug) {
    const p = getProject(slug);
    if (!p || (unit && !p.units.some((u) => u.slug === unit))) return NextResponse.rewrite(new URL("/_not-found", req.url), { status: 404 });
  }

  const q = req.nextUrl.searchParams;
  const utm = Object.fromEntries(UTM_KEYS.filter((k) => q.get(k)).map((k) => [k, q.get(k)!.slice(0, 100)]));
  const cp = q.get("cp")?.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32);
  if (!Object.keys(utm).length && !cp) return NextResponse.next();

  const prev = parseAttribution(req.cookies.get(ATTR_COOKIE)?.value);
  const next: Attribution = {
    utm: Object.keys(utm).length ? utm : prev.utm,
    cp: prev.cp || cp,
    firstSeen: prev.firstSeen || new Date().toISOString(),
  };
  const res = NextResponse.next();
  res.cookies.set(ATTR_COOKIE, encodeURIComponent(JSON.stringify(next)), {
    maxAge: ATTR_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res;
}

export const config = { matcher: ["/((?!api|admin|media/|_next|images|favicon).*)"] };
