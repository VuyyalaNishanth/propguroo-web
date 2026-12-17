import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { write } from "@/lib/server/db";
import { SESSION_COOKIE, bad, body, currentUser, publicName, str } from "@/lib/server/auth";

/** Who am I (name only). */
export async function GET(req: NextRequest) {
  const u = await currentUser(req);
  return NextResponse.json({ user: u ? { id: u.id, name: u.name, publicName: publicName(u.name) } : null });
}

/**
 * Start a session after the login screen. DEMO: OTP is not verified yet (see lib/server/auth.ts).
 * One user per phone number; the name is updated on each login.
 */
export async function POST(req: NextRequest) {
  const b = await body(req);
  const name = str(b?.name, 80);
  const phone = str(b?.phone, 10);
  if (name.length < 2) return bad("Please enter your name.");
  if (!/^[6-9]\d{9}$/.test(phone)) return bad("Please enter a valid 10-digit mobile number.");
  const token = crypto.randomBytes(32).toString("base64url");
  const user = await write((db) => {
    let u = db.users.find((x) => x.phone === phone);
    if (!u) {
      u = { id: crypto.randomUUID(), name, phone, createdAt: new Date().toISOString() };
      db.users.push(u);
    } else u.name = name;
    db.sessions[token] = { userId: u.id, createdAt: new Date().toISOString() };
    return u;
  });
  const res = NextResponse.json({ user: { id: user.id, name: user.name, publicName: publicName(user.name) } });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) await write((db) => void delete db.sessions[token]);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
