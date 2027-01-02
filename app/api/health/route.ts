import { db } from "@/lib/server/pg";

export const dynamic = "force-dynamic";

/** For the deploy script and Docker: 200 only when the database answers. */
export async function GET() {
  try {
    await (await db()).query("select 1");
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[health]", (e as Error).message);
    return Response.json({ ok: false }, { status: 503 });
  }
}
