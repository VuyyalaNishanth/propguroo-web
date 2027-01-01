import { headers } from "next/headers";

// Per internet address: 30 login requests in 10 minutes. The per-email limits live in the database.
const hits = new Map<string, { n: number; until: number }>();
export async function tooMany() {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const ip = (await headers()).get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
  const h = hits.get(ip);
  if (!h || h.until < now) hits.set(ip, { n: 1, until: now + 600_000 });
  else if (++h.n > 30) return true;
  return false;
}
