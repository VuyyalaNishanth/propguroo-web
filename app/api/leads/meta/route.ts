import { after, type NextRequest } from "next/server";
import { metaSigned, processAdLead, receiveMeta, sameText } from "@/lib/server/adLeads";
import { appKeys } from "@/lib/server/apps";

/**
 * Meta lead ads webhook: https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen
 * Meta keeps trying for 36 hours when the answer is not 200.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const keys = await appKeys("meta").catch(() => null);
  if (!keys?.verify || q.get("hub.mode") !== "subscribe" || !sameText(q.get("hub.verify_token") ?? "", keys.verify)) return new Response("Wrong verify token", { status: 403 });
  return new Response(q.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
}

export async function POST(req: NextRequest) {
  try {
    const keys = await appKeys("meta");
    if (!keys) return new Response("Meta leads are not set up yet", { status: 503 });
    const raw = Buffer.from(await req.arrayBuffer());
    if (!metaSigned(raw, req.headers.get("x-hub-signature-256"), keys.secret)) return new Response("Wrong signature", { status: 401 });
    const ids = await receiveMeta(JSON.parse(raw.toString("utf8")), keys.page);
    after(async () => {
      for (const id of ids) await processAdLead("meta", id);
    });
    return new Response("ok");
  } catch (e) {
    console.error("[ad lead] meta lead not received", (e as Error).message);
    return new Response("Could not save the lead, please try again", { status: 503 });
  }
}
