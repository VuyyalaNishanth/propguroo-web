import { after, NextResponse, type NextRequest } from "next/server";
import { processAdLead, receiveGoogle, sameText } from "@/lib/server/adLeads";
import { appKeys } from "@/lib/server/apps";
import { body, str } from "@/lib/server/auth";

/**
 * Google Ads lead form webhook: https://developers.google.com/google-ads/webhook/docs/implementation
 * Google tries again after a 5xx answer and gives up after a 4xx.
 * ?property=<project address> and ?campaign=<name> may be added to the webhook address, one per form.
 */
const fail = (message: string, status: number) => NextResponse.json({ message }, { status });

export async function POST(req: NextRequest) {
  const b = await body(req);
  if (!b) return fail("Invalid request", 400);
  try {
    const keys = await appKeys("google");
    if (!keys) return fail("Google leads are not set up yet", 503);
    // Google's own samples spell it both ways.
    if (!sameText(str(b.google_key ?? b.Google_key, 2000), keys.key)) return fail("Wrong webhook key", 401);
    if (!str(b.lead_id)) return fail("lead_id is missing", 400);
    const id = await receiveGoogle(b, req.nextUrl.searchParams);
    if (id) after(() => processAdLead("google", id));
    return NextResponse.json({});
  } catch (e) {
    console.error("[ad lead] google lead not received", (e as Error).message);
    return fail("Could not save the lead, please try again", 503);
  }
}
