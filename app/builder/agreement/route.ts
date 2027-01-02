import { readAgreement, requireBuilder } from "@/lib/server/builders";

/** Only ever the builder's own agreement: the company comes from the login, not from the address. */
export async function GET() {
  const b = await requireBuilder();
  const f = await readAgreement({ builder: b.id }, b.company_id);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.bytes), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${f.name}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
