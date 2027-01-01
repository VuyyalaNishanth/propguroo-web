import { MEDIA_ID } from "@/lib/listing";
import { download } from "@/lib/server/download";
import { readDocument } from "@/lib/server/listings";
import { requireStaff } from "@/lib/server/staff";

/** BDMs check the documents too. Every download is logged. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  return download(MEDIA_ID.test(id) ? await readDocument({ staff }, id) : null);
}
