import { type NextRequest } from "next/server";
import { bad, body, str } from "@/lib/server/auth";
import { SIGNUP_COOKIE, createAccount, loggedIn, provenEmail, validPhone } from "@/lib/server/buyers";

/** Step 3, new buyers only: name and consent. The email comes from the signed cookie of step 2, never from the form. */
export async function POST(req: NextRequest) {
  const b = await body(req);
  const name = str(b?.name, 80);
  const phone = str(b?.phone, 10);
  if (name.length < 2) return bad("Please enter your name.");
  if (!validPhone(phone)) return bad("Please enter a valid 10-digit mobile number.");
  if (b?.consent !== true) return bad("Please accept the terms and privacy policy to continue.");
  const email = await provenEmail(req.cookies.get(SIGNUP_COOKIE)?.value);
  if (!email) return bad("This took too long. Please go back and ask for a new code.", 401);
  return loggedIn(await createAccount({ email, name, phone, whatsapp: b?.whatsapp === true }));
}
