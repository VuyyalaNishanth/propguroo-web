import { after, NextResponse, type NextRequest } from "next/server";
import { ATTR_COOKIE, parseAttribution } from "@/lib/attribution";
import { SITE } from "@/lib/data";
import { newId, write } from "@/lib/server/db";
import { bad, body, currentUser, str } from "@/lib/server/auth";
import { saveLead, type Lead } from "@/lib/server/crm";
import { mailLead } from "@/lib/server/leadMail";
import { tooManyEnquiries } from "@/lib/server/limit";

const SIZES = new Set(["2-3", "4-6", "7+", "not-sure"]);

/** Group Buy waitlist. One entry per phone number; signing up again updates it. Each one is also a lead, so the team sees it and calls. */
export async function POST(req: NextRequest) {
  const b = await body(req);
  const name = str(b?.name, 80);
  const phone = str(b?.phone, 10);
  const email = str(b?.email, 120);
  const groupSize = str(b?.groupSize, 20);
  const budget = str(b?.budget, 40);
  const interest = str(b?.interest, 300);
  if (name.length < 2) return bad("Please enter your name.");
  if (!/^[6-9]\d{9}$/.test(phone)) return bad("Please enter a valid 10-digit mobile number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please check your email address.");
  if (!SIZES.has(groupSize)) return bad("Please pick your group size.");
  if (b?.consent !== true) return bad("Please agree to be contacted about Group Buy.");
  if (await tooManyEnquiries()) return bad(`Too many requests. Please wait 10 minutes, or call us on ${SITE.phoneDisplay}.`, 429);

  let lead: Lead;
  try {
    const message = [`Group size: ${groupSize}`, budget && `Budget: ${budget}`, interest && `Looking for: ${interest}`, email && `Email: ${email}`].filter(Boolean).join(". ");
    lead = await saveLead({ kind: "group-buy", name, phone, message, sourcePage: "/group-buy", attribution: parseAttribution(req.cookies.get(ATTR_COOKIE)?.value) });
  } catch (e) {
    console.error("[waitlist] could not save", (e as Error).message);
    return bad(`We couldn't save your request. Please call us on ${SITE.phoneDisplay}.`, 503);
  }
  after(() => mailLead(lead));

  const me = await currentUser(req);
  const { duplicate } = await write((db) => {
    const ex = db.waitlist.find((w) => w.phone === phone);
    const row = { name, phone, email: email || undefined, groupSize, budget, interest, userId: me?.id };
    if (ex) {
      Object.assign(ex, row);
      return { duplicate: true };
    }
    db.waitlist.push({ id: newId(), ...row, createdAt: new Date().toISOString() });
    return { duplicate: false };
  });
  return NextResponse.json({ ok: true, duplicate }, { status: duplicate ? 200 : 201 });
}
