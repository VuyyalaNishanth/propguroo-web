import { NextResponse, type NextRequest } from "next/server";
import { getProject } from "@/lib/data";
import { companyOf } from "@/lib/server/registrations";

/** The builder an enquiry can be shared with, so the form can name them and ask the buyer. */
export async function GET(req: NextRequest) {
  const project = req.nextUrl.searchParams.get("project") ?? "";
  const c = getProject(project) ? await companyOf(project).catch(() => null) : null;
  return NextResponse.json({ name: c?.name ?? null }, { headers: { "Cache-Control": "no-store" } });
}
