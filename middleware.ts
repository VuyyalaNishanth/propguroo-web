import { NextResponse, type NextRequest } from "next/server";
import { ATTR_COOKIE, ATTR_MAX_AGE, UTM_KEYS, parseAttribution, type Attribution } from "@/lib/attribution";
import { BUILDERS } from "@/lib/builders";
import { LISTING_CATEGORIES, SERVICES, getProject } from "@/lib/data";
import { LEGAL_PAGES } from "@/lib/legal";

const has = (list: { slug: string }[], slug: string) => list.some((x) => x.slug === slug);
/** True for an address that looks like a page of ours but has nothing behind it. */
function missing(path: string) {
  const [, section, slug, unit, more] = path.split("/");
  if (!section) return false;
  if (!slug) {
    // A page added while the development server runs is not in the list yet. Names with a dot are files.
    return process.env.NODE_ENV === "production" && !section.includes(".") && !process.env.SITE_PAGES!.split(",").includes(section) && !has(LISTING_CATEGORIES, section);
  }
  if (section === "services") return !has(SERVICES, slug);
  if (section === "builders") return !has(BUILDERS, slug);
  if (section === "legal") return !LEGAL_PAGES.includes(slug);
  if (section !== "project") return false;
  const p = getProject(slug);
  const u = p?.units.find((x) => x.slug === unit);
  return !p || (!!unit && !u) || (more === "walk" && !u?.rooms?.length);
}

/** Store UTM tags and channel-partner code (?cp=) for 30 days. The first CP code keeps the credit. */
export function middleware(req: NextRequest) {
  // Pages are built per visit and start sending before they can say "not found", so unknown addresses stop here.
  if (missing(req.nextUrl.pathname)) return NextResponse.rewrite(new URL("/_not-found", req.url), { status: 404 });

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

// Node, so that it shares the list of live properties with the rest of the server.
// "builder/" is left out because a request that passes through here may not carry a file over 10 MB.
export const config = { runtime: "nodejs", matcher: ["/((?!api|admin|builder/|media/|_next|images|favicon).*)"] };
