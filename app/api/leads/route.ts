import { NextResponse, type NextRequest } from "next/server";
import { ATTR_COOKIE, parseAttribution } from "@/lib/attribution";

/**
 * One lead API for every enquiry (architecture doc, "Lead flow").
 * STUB: validates, de-duplicates in memory and acknowledges. Nothing is persisted yet —
 * wire to Payload (Leads collection, status "New") + RM assignment + WhatsApp once the backend exists.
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

// Demo-only dedupe: one buyer phone = one lead per project (resets on server restart).
const seen = new Map<string, string>();

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { kind, name, phone, project, unit, service, city, when, message, sourcePage } = body as Record<string, string | undefined>;

  if (!kind || !KINDS.has(kind)) return NextResponse.json({ error: "Unknown enquiry type" }, { status: 400 });
  if (!name || name.trim().length < 2 || name.length > 80) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!phone || !/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: "Please enter a valid 10-digit mobile number." }, { status: 400 });
  if (kind === "site-visit" && (!when || Number.isNaN(Date.parse(when)))) return NextResponse.json({ error: "Please pick a date and time for the visit." }, { status: 400 });
  if (city && !/^[a-z-]{2,30}$/.test(city)) return NextResponse.json({ error: "Unknown city" }, { status: 400 });
  if (message && message.length > 1000) return NextResponse.json({ error: "Message is too long." }, { status: 400 });

  const attribution = parseAttribution(req.cookies.get(ATTR_COOKIE)?.value);
  const key = `${phone}:${project ?? service ?? city ?? kind}`;
  const existing = seen.get(key);
  if (existing) {
    // Repeat enquiry: adds a note to the existing lead instead of a new one; first CP code keeps credit.
    return NextResponse.json({ ok: true, id: existing, duplicate: true });
  }

  const id = crypto.randomUUID();
  seen.set(key, id);
  // Never log the buyer's phone number.
  console.info("[lead]", { id, kind, project, unit, service, city, when, sourcePage, attribution, status: "New" });

  return NextResponse.json({ ok: true, id, duplicate: false }, { status: 201 });
}
