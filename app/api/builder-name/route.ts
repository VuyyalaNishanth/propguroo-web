import { NextResponse, type NextRequest } from "next/server";
import { companyOf } from "@/lib/server/registrations";

/** The builder an enquiry can be shared with, so the form can name them and ask the buyer. */
export async function GET(req: NextRequest) {
  const c = await companyOf(req.nextUrl.searchParams.get("project")?.slice(0, 100) ?? null).catch(() => null);
  return NextResponse.json({ name: c?.name ?? null }, { headers: { "Cache-Control": "no-store" } });
}
