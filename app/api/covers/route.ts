import { NextResponse } from "next/server";
import { covers } from "@/lib/server/media";

export const dynamic = "force-dynamic";

/** Cover photos for the property cards. Without them the cards keep their built-in photo. */
export async function GET() {
  const data = await covers().catch((e) => {
    console.error("[media]", (e as Error).message);
    return {};
  });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-cache" } });
}
