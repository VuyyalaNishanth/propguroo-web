import { headers } from "next/headers";

// Per internet address: 30 login requests in 10 minutes. Buyers count separately and get more, because phones on one mobile network share an address. The per-email limits live in the database.
const hits = new Map<string, { n: number; until: number }>();
export async function tooMany(who: "team" | "buyer" = "team") {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const ip = `${who}:${(await headers()).get("x-forwarded-for")?.split(",").pop()?.trim() || "local"}`;
  const h = hits.get(ip);
  if (!h || h.until < now) hits.set(ip, { n: 1, until: now + 600_000 });
  else if (++h.n > (who === "buyer" ? 100 : 30)) return true;
  return false;
}
