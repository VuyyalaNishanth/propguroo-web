import { requireBuilder } from "@/lib/server/builders";
import { toCsv } from "@/lib/server/csv";
import { TEMPLATE } from "@/lib/server/unitSheet";

export async function GET() {
  await requireBuilder();
  return new Response(toCsv(TEMPLATE), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="propguroo-units.csv"', "Cache-Control": "no-store" } });
}
