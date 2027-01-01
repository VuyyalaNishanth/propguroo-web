import { readPhoto } from "@/lib/server/media";

/** Property photos. Each file name is used once, so browsers may keep the file. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const photo = await readPhoto((await params).file);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
