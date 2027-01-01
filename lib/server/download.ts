/** Always downloaded, never shown inside our own page, because someone outside PropGuroo made this file. */
export const download = (f: { name: string; bytes: Buffer } | null) =>
  f
    ? new Response(new Uint8Array(f.bytes), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${f.name}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } })
    : new Response("Not found", { status: 404 });
