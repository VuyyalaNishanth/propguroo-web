import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { MAX_PHOTO_MB } from "@/lib/media";
import { addPhoto } from "@/lib/server/media";
import { currentStaff } from "@/lib/server/staff";

/** One photo per request. A route, not an action, because phone photos are larger than the action limit. */
export async function POST(req: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const me = await currentStaff();
  if (me?.role !== "admin") return fail("Please log in as admin again.", 403);
  const max = MAX_PHOTO_MB * 1024 * 1024;
  const size = Number(req.headers.get("content-length"));
  if (!size) return fail("not received", 411);
  if (size > max + 10_000) return fail(`larger than ${MAX_PHOTO_MB} MB`, 413);
  try {
    const f = await req.formData();
    const photo = f.get("photo");
    const slug = String(f.get("slug") ?? "");
    if (!(photo instanceof File) || !photo.size) return fail("no photo received", 400);
    if (photo.size > max) return fail(`larger than ${MAX_PHOTO_MB} MB`, 413);
    const error = await addPhoto(me, slug, Buffer.from(await photo.arrayBuffer()));
    if (error) return fail(error, 400);
    revalidatePath("/admin/properties", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[media] upload failed", (e as Error).message);
    return fail("could not be saved. Please try again", 500);
  }
}
