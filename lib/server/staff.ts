/** Staff login: work email + a 6-digit code sent to it. Separate from the buyer login. */

import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { makeCode, useCode } from "./codes";
import { db } from "./pg";

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: "admin" | "bdm";
  areas: string[];
}

const COOKIE = "pg_staff";
const HOURS = 12;
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const cleanEmail = (v: unknown) => String(v ?? "").trim().toLowerCase().slice(0, 200);

/** Addresses in ADMIN_EMAILS can always sign in as admin. This is how the first admin gets in. */
const rootAdmins = () => (process.env.ADMIN_EMAILS ?? "").split(",").map(cleanEmail).filter(Boolean);

/** A new code for this address, or null when it is not staff or has asked too often. The caller must not tell the visitor which. */
export async function issueCode(email: string): Promise<string | null> {
  const d = await db();
  if (rootAdmins().includes(email))
    await d.query("insert into staff (name, email, role) values ($1, $2, 'admin') on conflict (email) do nothing", [email.split("@")[0], email]);
  const [staff] = await d.query("select 1 from staff where email = $1 and active", [email]);
  if (!staff) return null;
  return makeCode(email);
}

export async function signIn(email: string, code: string): Promise<boolean> {
  if (!(await useCode(email, code))) return false;
  const d = await db();
  const token = crypto.randomBytes(32).toString("base64url");
  const [s] = await d.query<{ staff_id: string }>(
    `insert into staff_sessions (token_hash, staff_id, expires_at)
     select $1, id, now() + make_interval(hours => $3::int) from staff where email = $2 and active returning staff_id`,
    [sha(token), email, HOURS]
  );
  if (!s) return false;
  await d.query("insert into activity_log (staff_id, action) values ($1, 'login')", [s.staff_id]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: HOURS * 3600 });
  return true;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await db()).query("delete from staff_sessions where token_hash = $1", [sha(token)]);
  jar.delete({ name: COOKIE, path: "/admin" });
}

export const currentStaff = cache(async (): Promise<Staff | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [s] = await (await db()).query<Staff>(
    `select s.id, s.name, s.email, s.role, s.areas from staff_sessions x join staff s on s.id = x.staff_id
     where x.token_hash = $1 and x.expires_at > now() and s.active`,
    [sha(token)]
  );
  return s ?? null;
});

/** Call this first in every admin page and action. Hiding a button is not protection. */
export async function requireStaff(role?: "admin"): Promise<Staff> {
  const s = await currentStaff();
  if (!s) redirect("/admin/login");
  if (role === "admin" && s.role !== "admin") redirect("/admin/today");
  return s;
}
