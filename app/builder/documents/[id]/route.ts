import { MEDIA_ID } from "@/lib/listing";
import { requireBuilder } from "@/lib/server/builders";
import { download } from "@/lib/server/download";
import { readDocument } from "@/lib/server/listings";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const builder = await requireBuilder();
  const { id } = await params;
  return download(MEDIA_ID.test(id) ? await readDocument({ builder }, id) : null);
}
