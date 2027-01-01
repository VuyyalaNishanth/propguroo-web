/** Property photos (files in <data dir>/media, included in backups of that folder) and links to video and tours. */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { getProject, type Project } from "@/lib/data";
import { LINKS, MAX_PHOTOS, embedUrl, type LinkKind, type PropertyMedia } from "@/lib/media";
import { DATA_DIR, db, type Queryable } from "./pg";
import type { Staff } from "./staff";

const DIR = path.join(DATA_DIR, "media");
const FILE = /^[0-9a-f-]{36}\.webp$/;
const src = (id: string) => `/media/${id}.webp`;

export interface Photo {
  id: string;
  src: string;
}
interface Row {
  id: string;
  project: string;
  kind: "photo" | LinkKind;
  url: string | null;
}
const SELECT = "select id, project, kind, url from property_media";
const ORDER = "order by position, created_at, id";

const build = (rows: Row[]): PropertyMedia => ({
  photos: rows.filter((r) => r.kind === "photo").map((r) => src(r.id)),
  links: Object.fromEntries(rows.filter((r) => r.kind !== "photo").map((r) => [r.kind, embedUrl(r.kind as LinkKind, r.url!)]).filter(([, u]) => u)),
});

/** For the public site: a database problem must never take a property page down, so it falls back to the built-in photos. */
export async function withMedia(p: Project): Promise<{ p: Project; media: PropertyMedia | null }> {
  try {
    const media = build(await (await db()).query<Row>(`${SELECT} where project = $1 ${ORDER}`, [p.slug]));
    return media.photos.length ? { p: { ...p, image: media.photos[0], gallery: media.photos }, media } : { p, media: null };
  } catch (e) {
    console.error("[media]", (e as Error).message);
    return { p, media: null };
  }
}

/** slug → cover photo, only for properties that have photos of their own. */
export async function covers(): Promise<Record<string, string>> {
  const rows = await (await db()).query<{ project: string; id: string }>("select distinct on (project) project, id from property_media where kind = 'photo' order by project, position, created_at, id");
  return Object.fromEntries(rows.map((r) => [r.project, src(r.id)]));
}

export async function listMedia() {
  const rows = await (await db()).query<Row>(`${SELECT} ${ORDER}`);
  return (slug: string) => build(rows.filter((r) => r.project === slug));
}

export async function propertyMedia(slug: string) {
  const rows = await (await db()).query<Row>(`${SELECT} where project = $1 ${ORDER}`, [slug]);
  return {
    photos: rows.filter((r) => r.kind === "photo").map((r): Photo => ({ id: r.id, src: src(r.id) })),
    links: Object.fromEntries(rows.filter((r) => r.kind !== "photo").map((r) => [r.kind, r.url])) as Partial<Record<LinkKind, string>>,
    embeds: build(rows).links,
  };
}

/** One change at a time per property, so two people cannot pass the photo limit or mix up the order. */
async function lock(q: Queryable, slug: string) {
  await q.query("select pg_advisory_xact_lock(hashtext($1))", [`media:${slug}`]);
}
const log = (q: Queryable, me: Staff, action: string, slug: string, what: string) =>
  q.query("insert into activity_log (staff_id, action, record, data) values ($1,$2,$3,$4::jsonb)", [me.id, action, slug, JSON.stringify({ what })]);

/** Re-encodes the picture: this fixes its rotation and removes hidden details such as the GPS position. */
export async function preparePhoto(bytes: Buffer): Promise<Buffer | string> {
  try {
    const img = sharp(bytes, { limitInputPixels: 80_000_000, failOn: "error" });
    const m = await img.metadata();
    if (!["jpeg", "png", "webp"].includes(m.format ?? "")) return "only JPG, PNG and WebP photos work";
    if (Math.max(m.width ?? 0, m.height ?? 0) < 1000) return "too small, the longer side must be at least 1000 pixels";
    return await img.rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).webp({ quality: 82 }).toBuffer();
  } catch {
    return "could not be read. Only JPG, PNG and WebP photos work";
  }
}
export async function storePhoto(out: Buffer) {
  const id = crypto.randomUUID();
  const file = path.join(DIR, `${id}.webp`);
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(file, out, { flag: "wx" });
  return { id, file };
}

export async function addPhoto(me: Staff, slug: string, bytes: Buffer): Promise<string | null> {
  if (!getProject(slug)) return "This property is not on the website.";
  const out = await preparePhoto(bytes);
  if (typeof out === "string") return out;
  const { id, file } = await storePhoto(out);
  let error: string | null = null;
  try {
    error = await (await db()).tx(async (q) => {
      await lock(q, slug);
      const [c] = await q.query<{ n: number; last: number }>("select count(*)::int as n, coalesce(max(position), 0)::int as last from property_media where project = $1 and kind = 'photo'", [slug]);
      if (c.n >= MAX_PHOTOS) return `not added, a property can have ${MAX_PHOTOS} photos`;
      await q.query("insert into property_media (id, project, kind, position, added_by) values ($1,$2,'photo',$3,$4)", [id, slug, c.last + 1, me.id]);
      await log(q, me, "media added", slug, "photo");
      return null;
    });
    return error;
  } catch (e) {
    error = "failed";
    throw e;
  } finally {
    if (error) await fs.unlink(file).catch(() => undefined);
  }
}

export async function movePhoto(me: Staff, slug: string, id: string, to: string): Promise<string | null> {
  return (await db()).tx(async (q) => {
    await lock(q, slug);
    const ids = (await q.query<{ id: string }>(`select id from property_media where project = $1 and kind = 'photo' ${ORDER}`, [slug])).map((r) => r.id);
    const from = ids.indexOf(id);
    const at = to === "first" ? 0 : to === "back" ? from - 1 : to === "next" ? from + 1 : -1;
    if (from < 0 || at < 0 || at >= ids.length) return "This photo cannot be moved there. Please refresh the page.";
    ids.splice(at, 0, ...ids.splice(from, 1));
    await q.query("update property_media m set position = x.n from jsonb_array_elements_text($1::jsonb) with ordinality as x(id, n) where m.id = x.id::uuid", [JSON.stringify(ids)]);
    await log(q, me, "media changed", slug, "photo order");
    return null;
  });
}

export async function removePhoto(me: Staff, slug: string, id: string): Promise<string | null> {
  const error = await (await db()).tx(async (q) => {
    await lock(q, slug);
    const rows = await q.query<Row>(`${SELECT} where project = $1`, [slug]);
    if (!rows.some((r) => r.id === id && r.kind === "photo")) return "This photo was already removed.";
    if (rows.filter((r) => r.kind === "photo").length === 1 && rows.length > 1) return "A property with a video or tour needs at least one photo.";
    await q.query("delete from property_media where id = $1", [id]);
    await q.query("delete from listing_files where id = $1", [id]);
    await log(q, me, "media removed", slug, "photo");
    return null;
  });
  if (!error) await fs.unlink(path.join(DIR, `${id}.webp`)).catch((e) => console.error("[media] file not deleted", (e as NodeJS.ErrnoException).code));
  return error;
}

/** An empty link removes it. */
export async function setLink(me: Staff, slug: string, kind: string, link: string): Promise<string | null> {
  if (!getProject(slug)) return "This property is not on the website.";
  if (!Object.hasOwn(LINKS, kind)) return "Unknown link.";
  const k = kind as LinkKind;
  if (link && !embedUrl(k, link)) return `This link does not work here. Paste a ${LINKS[k].hint}.`;
  return (await db()).tx(async (q) => {
    await lock(q, slug);
    if (!link) {
      const [gone] = await q.query("delete from property_media where project = $1 and kind = $2 returning id", [slug, k]);
      if (gone) await log(q, me, "media removed", slug, k);
      return null;
    }
    const [photo] = await q.query("select 1 from property_media where project = $1 and kind = 'photo' limit 1", [slug]);
    if (!photo) return "Add at least one photo first.";
    await q.query("delete from property_media where project = $1 and kind = $2", [slug, k]);
    await q.query("insert into property_media (project, kind, url, added_by) values ($1,$2,$3,$4)", [slug, k, link, me.id]);
    await log(q, me, "media added", slug, k);
    return null;
  });
}

export async function readPhoto(name: string): Promise<Buffer | null> {
  if (!FILE.test(name)) return null;
  return fs.readFile(path.join(DIR, name)).catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return null;
    throw e;
  });
}
