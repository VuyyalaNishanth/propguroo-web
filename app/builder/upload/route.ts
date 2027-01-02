import { NextResponse } from "next/server";
import { MAX_DOC_MB } from "@/lib/listing";
import { MAX_PHOTO_MB } from "@/lib/media";
import { currentBuilder } from "@/lib/server/builders";
import { addListingFile } from "@/lib/server/listings";

/** One photo, floor plan or document per request. A route, because these files are larger than the action limit. */
export async function POST(req: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const b = await currentBuilder();
  if (!b) return fail("please log in again", 403);
  const size = Number(req.headers.get("content-length"));
  if (!size) return fail("not received", 411);
  if (size > MAX_DOC_MB * 1024 * 1024 + 20_000) return fail(`larger than ${MAX_DOC_MB} MB`, 413);
  try {
    const f = await req.formData();
    const file = f.get("file");
    const kind = String(f.get("kind") ?? "");
    if (!(file instanceof File) || !file.size) return fail("no file received", 400);
    if (kind !== "document" && kind !== "paper" && file.size > MAX_PHOTO_MB * 1024 * 1024) return fail(`larger than ${MAX_PHOTO_MB} MB`, 413);
    const r = await addListingFile(b, String(f.get("slug") ?? ""), kind, file.name, Buffer.from(await file.arrayBuffer()));
    return "error" in r ? fail(r.error, 400) : NextResponse.json(r);
  } catch (e) {
    console.error("[builder] upload failed", (e as Error).message);
    return fail("could not be saved. Please try again", 500);
  }
}
