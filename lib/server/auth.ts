import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { read, type DbUser } from "./db";

/**
 * Buyer session: an httpOnly cookie that points at a server-side session row.
 * It starts only after a code sent to the buyer's email came back (app/api/session).
 */
export const SESSION_COOKIE = "pg_session";
export const VISITOR_COOKIE = "pg_vid";
export const SESSION_DAYS = 30;

/** Only the hash of a session cookie is stored, so the data file cannot be used to log in. */
export const sessionKey = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
export const sessionLive = (s: { createdAt: string }) => Date.parse(s.createdAt) > Date.now() - SESSION_DAYS * 86_400_000;

export async function currentUser(req: NextRequest): Promise<(DbUser & { email: string }) | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return read((db) => {
    const s = db.sessions[sessionKey(token)];
    const u = s && sessionLive(s) ? db.users.find((x) => x.id === s.userId) : undefined;
    return u?.email ? { ...u, email: u.email } : null;
  });
}

/** "Bhargav S." — what other buyers see. Emails and phone numbers are only ever returned to their owner. */
export function publicName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.pop();
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}

export const unauthorized = () => Response.json({ error: "Please log in first." }, { status: 401 });
export const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
