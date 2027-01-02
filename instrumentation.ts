/**
 * Opens the database when the server starts, so the first visitor does not wait for it.
 * It also keeps the embedded database from starting inside a page render, which fails in development:
 * React's debug tools try to copy the database's memory ("ArrayBuffer is not detachable").
 */
export async function register() {
  // The import has to stay inside this check: Next also builds this file for a runtime without file access.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { db } = await import("@/lib/server/pg");
    await db().catch((e) => console.error("[db] could not open at start, will try again on the next request:", (e as Error).message));
    const { loadListings } = await import("@/lib/server/listings");
    await loadListings();
    // Another server process may have approved or taken down a listing.
    const w = globalThis as unknown as { __pgTimer?: NodeJS.Timeout };
    clearInterval(w.__pgTimer);
    w.__pgTimer = setInterval(loadListings, 30_000);
    w.__pgTimer.unref();
    (await import("@/lib/server/adLeads")).startAdLeads();
  }
}
