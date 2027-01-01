import { readProof } from "@/lib/server/registrations";
import { requireStaff } from "@/lib/server/staff";

/** Always downloaded, never shown inside our own page, because someone outside PropGuroo made this file. */
export async function GET(_: Request, { params }: { params: Promise<{ no: string }> }) {
  const me = await requireStaff("admin");
  const { no } = await params;
  const f = /^\d{1,9}$/.test(no) ? await readProof(me, Number(no)) : null;
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${f.name}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
