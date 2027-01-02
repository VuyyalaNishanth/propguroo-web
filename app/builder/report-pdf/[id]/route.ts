import { requireBuilder } from "@/lib/server/builders";
import { download } from "@/lib/server/download";
import { pdfOf } from "@/lib/server/growth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return download(await pdfOf({ builder: await requireBuilder() }, (await params).id));
}
