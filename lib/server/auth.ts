import type { NextRequest } from "next/server";
import { read, type DbUser } from "./db";

/**
 * Pilot session: an httpOnly cookie that points at a server-side session row.
 * DEMO: the login step does not verify the OTP yet, so the phone number is not proven.
 * Production needs a real OTP check (MSG91 or similar) before a session is created.
 */
export const SESSION_COOKIE = "pg_session";
export const VISITOR_COOKIE = "pg_vid";

export async function currentUser(req: NextRequest): Promise<DbUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return read((db) => {
    const s = db.sessions[token];
    return s ? db.users.find((u) => u.id === s.userId) ?? null : null;
  });
}

/** "Bhargav S." — what other buyers see. Phone numbers are never returned by the API. */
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
