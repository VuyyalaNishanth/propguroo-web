import { download } from "@/lib/server/download";
import { pdfOf } from "@/lib/server/growth";
import { requireStaff } from "@/lib/server/staff";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return download(await pdfOf({ staff: await requireStaff("admin") }, (await params).id));
}
