import { NextResponse, type NextRequest } from "next/server";
import { SITE } from "@/lib/data";
import { bad, body } from "@/lib/server/auth";
import { codeFor, validEmail } from "@/lib/server/buyers";
import { makeCode, sendCode } from "@/lib/server/codes";
import { mailReady } from "@/lib/server/leadMail";
import { tooMany } from "@/lib/server/limit";
import { cleanEmail } from "@/lib/server/staff";

/** Step 1 of the buyer login: emails a 6-digit code. Anyone may ask, so the answer is the same with or without an account. */
export async function POST(req: NextRequest) {
  const email = cleanEmail((await body(req))?.email);
  if (await tooMany("buyer")) return bad("Too many tries. Please wait 10 minutes.", 429);
  if (!validEmail(email)) return bad("Please enter a valid email address.");
  if (process.env.NODE_ENV === "production" && !(await mailReady())) return bad(`Login is not open yet. You can still send an enquiry, or call us on ${SITE.phoneDisplay}.`, 503);
  const code = await makeCode(codeFor(email));
  // `sent` tells the page that an earlier code may still work, so it shows the code boxes.
  if (!code) return NextResponse.json({ error: "Please use the code we already sent, or wait a little before asking for a new one.", sent: true }, { status: 429 });
  if (!(await sendCode(email, code, "buyer"))) return bad(`We couldn't send the email. Please try again in a minute, or call us on ${SITE.phoneDisplay}.`, 503);
  return NextResponse.json({ ok: true });
}
