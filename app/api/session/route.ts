import { NextResponse, type NextRequest } from "next/server";
import { write } from "@/lib/server/db";
import { SESSION_COOKIE, bad, body, currentUser, publicName, sessionKey, str } from "@/lib/server/auth";
import { askProfile, codeFor, loggedIn, openAccount, validEmail, validPhone } from "@/lib/server/buyers";
import { useCode as checkCode } from "@/lib/server/codes";
import { tooMany } from "@/lib/server/limit";
import { cleanEmail } from "@/lib/server/staff";

/** Who am I (name only). */
export async function GET(req: NextRequest) {
  const u = await currentUser(req);
  return NextResponse.json({ user: u ? { id: u.id, name: u.name, publicName: publicName(u.name) } : null });
}

/** Step 2 of the login: the code from the email. Opens the account, or answers `user: null` when the buyer is new (then ./signup). */
export async function POST(req: NextRequest) {
  const b = await body(req);
  const email = cleanEmail(b?.email);
  const phone = str(b?.phone, 10);
  if (await tooMany("buyer")) return bad("Too many tries. Please wait 10 minutes.", 429);
  if (!validEmail(email)) return bad("Please enter a valid email address.");
  if (!validPhone(phone)) return bad("Please enter a valid 10-digit mobile number.");
  if (!(await checkCode(codeFor(email), str(b?.code, 6)))) return bad("That code is wrong or has expired.");
  const opened = await openAccount(email, phone);
  return opened ? loggedIn(opened) : askProfile(email);
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) await write((db) => void delete db.sessions[sessionKey(token)]);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
