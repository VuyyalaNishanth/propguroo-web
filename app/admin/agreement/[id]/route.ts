import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { MAX_AGREEMENT_MB } from "@/lib/booking";
import { readAgreement, saveAgreement } from "@/lib/server/builders";
import { currentStaff, requireStaff } from "@/lib/server/staff";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const me = await requireStaff("admin");
  const f = await readAgreement({ staff: me.id }, (await params).id);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${f.name}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

/** A route, because the file can be larger than the action limit. */
export async function POST(req: Request, { params }: Ctx) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const me = await currentStaff();
  if (me?.role !== "admin") return fail("Please log in again.", 403);
  const size = Number(req.headers.get("content-length"));
  if (!size) return fail("The file was not received.", 411);
  if (size > MAX_AGREEMENT_MB * 1024 * 1024 + 20_000) return fail(`The agreement is larger than ${MAX_AGREEMENT_MB} MB.`, 413);
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || !file.size) return fail("Choose the agreement file.", 400);
    const error = await saveAgreement(me, (await params).id, Buffer.from(await file.arrayBuffer()));
    if (error) return fail(error, 400);
    revalidatePath("/admin/builders");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[admin] agreement upload failed", (e as Error).message);
    return fail("This could not be saved. Please try again.", 500);
  }
}
