import { headers } from "next/headers";

// Per internet address, in 10 minutes: 30 login requests, or `max` of another kind. The per-email limits live in the database.
const hits = new Map<string, { n: number; until: number }>();
export async function tooMany(kind = "login", max = 30) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const ip = (await headers()).get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
  const key = `${kind}:${ip}`;
  const h = hits.get(key);
  if (!h || h.until < now) hits.set(key, { n: 1, until: now + 600_000 });
  else if (++h.n > max) return true;
  return false;
}

/** Enquiry forms. Generous, because many phones can share one address. Shared by every form, so they count together. */
export const tooManyEnquiries = () => tooMany("enquiry", 40);
