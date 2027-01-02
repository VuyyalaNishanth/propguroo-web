import { after, NextResponse, type NextRequest } from "next/server";
import { ATTR_COOKIE, parseAttribution } from "@/lib/attribution";
import { SITE } from "@/lib/data";
import { bad, body, str } from "@/lib/server/auth";
import { mailLead } from "@/lib/server/leadMail";
import { tooManyEnquiries } from "@/lib/server/limit";
import { enquiryMail } from "@/lib/server/registrations";
import { saveLead, type Lead } from "@/lib/server/crm";

/**
 * One lead API for every enquiry (architecture doc, "Lead flow").
 * The buyer sees success only after the enquiry is saved; the help desk email follows in the background.
 */

const KINDS = new Set([
  "site-visit",
  "expert",
  "callback",
  "whatsapp",
  "service",
  "commercial-notify",
  "resale",
  "contact",
  "city-notify",
  "help",
]);

export async function POST(req: NextRequest) {
  const b = await body(req);
  if (!b) return bad("Invalid request");

  const opt = (v: unknown, max: number) => str(v, max) || undefined;
  const kind = str(b.kind, 40);
  const name = str(b.name, 81).replace(/\s+/g, " ");
  const phone = str(b.phone, 20);
  const when = opt(b.when, 40);
  const city = opt(b.city, 40);
  const message = opt(b.message, 1001);

  if (!KINDS.has(kind)) return bad("Unknown enquiry type");
  if (name.length < 2 || name.length > 80) return bad("Please enter your name.");
  if (!/^[6-9]\d{9}$/.test(phone)) return bad("Please enter a valid 10-digit mobile number.");
  if (when ? Number.isNaN(Date.parse(when)) : kind === "site-visit") return bad("Please pick a date and time for the visit.");
  if (city && !/^[a-z-]{2,30}$/.test(city)) return bad("Unknown city");
  if (message && message.length > 1000) return bad("Message is too long.");

  if (await tooManyEnquiries()) return bad(`Too many requests. Please wait 10 minutes, or call us on ${SITE.phoneDisplay}.`, 429);

  let lead: Lead;
  try {
    lead = await saveLead({
      kind,
      name,
      phone,
      project: opt(b.project, 100),
      unit: opt(b.unit, 100),
      service: opt(b.service, 100),
      city,
      when,
      message,
      sourcePage: opt(b.sourcePage, 200),
      shareWith: opt(b.shareWith, 120),
      attribution: parseAttribution(req.cookies.get(ATTR_COOKIE)?.value),
    });
  } catch (e) {
    console.error("[lead] could not save an enquiry", (e as Error).message);
    return bad(`We couldn't save your request. Please call us on ${SITE.phoneDisplay}.`, 503);
  }

  // Never log the buyer's name or phone number.
  console.info("[lead] saved", { id: lead.id, kind, repeat: lead.repeat });
  after(() => mailLead(lead));
  if (lead.sentTo) after(() => enquiryMail(lead.sentTo!, Number(lead.id.slice(3)), lead.project));

  return NextResponse.json({ ok: true, id: lead.id, duplicate: lead.repeat }, { status: lead.repeat ? 200 : 201 });
}
