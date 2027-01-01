import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentBuilder } from "@/lib/server/builders";
import { mailReady, sendMail } from "@/lib/server/leadMail";
import { MAX_PROOF_MB, disputeEnquiry } from "@/lib/server/registrations";

/** "Already our lead", with its proof file. A route, because the file can be larger than the action limit. */
export async function POST(req: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  const b = await currentBuilder();
  if (!b) return fail("Please log in again.", 403);
  const size = Number(req.headers.get("content-length"));
  if (!size) return fail("The form was not received.", 411);
  if (size > MAX_PROOF_MB * 1024 * 1024 + 20_000) return fail(`The proof is larger than ${MAX_PROOF_MB} MB.`, 413);
  try {
    const f = await req.formData();
    const file = f.get("proof");
    const no = Number(f.get("no"));
    if (!Number.isSafeInteger(no)) return fail("Unknown enquiry.", 400);
    if (!(file instanceof File) || !file.size) return fail("Choose your proof file.", 400);
    const error = await disputeEnquiry(b, no, { date: String(f.get("date") ?? ""), note: String(f.get("note") ?? "").trim().slice(0, 1000), file: Buffer.from(await file.arrayBuffer()) });
    if (error) return fail(error, 400);
    after(async () => {
      if (await mailReady()) await sendMail({ subject: `Dispute to decide: PG-${no}`, text: `${b.company} says PG-${no} was already their buyer. Please decide in the admin panel, under Builders.` }).catch((e) => console.error("[builder] dispute email failed", (e as Error).message));
    });
    revalidatePath("/builder", "layout");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[builder] dispute failed", (e as Error).message);
    return fail("This could not be saved. Please try again.", 500);
  }
}
