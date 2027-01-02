/**
 * Buyer login: a 6-digit code sent to the buyer's email, with the mobile number linked to that account.
 *
 * The email is the only thing that is checked, so it alone decides which account opens. The mobile number is stored as
 * typed and is never looked up: knowing someone's number opens nothing, and the site never says that a number is in use.
 */

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_DAYS, publicName, sessionKey, sessionLive } from "./auth";
import { write, type Db, type DbUser } from "./db";
import { keyedHash } from "./pg";

/** One plain address. Commas, brackets and quotes are refused, because a mail server could read those as a different address. */
export const validEmail = (v: string) => /^[^\s@,;:<>()[\]\\"]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v);
export const validPhone = (v: string) => /^[6-9]\d{9}$/.test(v);
export const codeFor = (email: string) => `buyer:${email}`;

const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;

function open(db: Db, u: DbUser) {
  for (const [k, s] of Object.entries(db.sessions)) if (!sessionLive(s)) delete db.sessions[k];
  const token = crypto.randomBytes(32).toString("base64url");
  db.sessions[sessionKey(token)] = { userId: u.id, createdAt: new Date().toISOString() };
  return { token, user: { ...u } };
}
type Opened = ReturnType<typeof open>;

/** Call only once the email is proven. Null when it has no account yet. A newly typed number replaces the old one. */
export const openAccount = (email: string, phone: string) =>
  write((db): Opened | null => {
    const u = db.users.find((x) => x.email === email);
    if (!u) return null;
    u.phone = phone;
    return open(db, u);
  });

/** Call only once the email is proven. Sending the form twice makes one account. */
export const createAccount = (n: { email: string; name: string; phone: string; whatsapp: boolean }) =>
  write((db): Opened => {
    let u = db.users.find((x) => x.email === n.email);
    if (!u) {
      const now = new Date().toISOString();
      u = { id: crypto.randomUUID(), ...n, consentAt: now, createdAt: now };
      db.users.push(u);
    }
    return open(db, u);
  });

/** The reply to the buyer's own browser, with the session cookie. */
export function loggedIn({ token, user: u }: Opened) {
  const res = NextResponse.json({ user: { id: u.id, name: u.name, publicName: publicName(u.name), email: u.email, phone: u.phone, whatsapp: u.whatsapp === true } });
  res.cookies.set(SESSION_COOKIE, token, { ...cookie, path: "/", maxAge: 86_400 * SESSION_DAYS });
  res.cookies.delete({ name: SIGNUP_COOKIE, path: "/api/session" });
  return res;
}

/* ---------- Between the code and the name: a signed note, in this browser only, that the email was proven ---------- */

export const SIGNUP_COOKIE = "pg_signup";
const SIGNUP_MINUTES = 20;
const sign = (email: string, until: string) => keyedHash(`buyer-signup:${until}:${email}`);

export async function askProfile(email: string) {
  const until = String(Date.now() + SIGNUP_MINUTES * 60_000);
  const res = NextResponse.json({ user: null });
  res.cookies.set(SIGNUP_COOKIE, `${until}.${await sign(email, until)}.${Buffer.from(email).toString("base64url")}`, { ...cookie, path: "/api/session", maxAge: SIGNUP_MINUTES * 60 });
  return res;
}

/** The proven email, or null when the note is missing, changed or too old. */
export async function provenEmail(note: string | undefined): Promise<string | null> {
  const [until, mac, encoded] = (note ?? "").split(".");
  if (!encoded || !(Number(until) > Date.now())) return null;
  const email = Buffer.from(encoded, "base64url").toString();
  const want = Buffer.from(await sign(email, until));
  const got = Buffer.from(mac);
  return got.length === want.length && crypto.timingSafeEqual(got, want) ? email : null;
}
