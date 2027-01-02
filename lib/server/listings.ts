/**
 * Properties the builders add: draft → review → live, with admin's decision in between.
 *
 * Buyers only ever see `live`. A change to a live property is a separate draft, so the approved version stays on
 * the site until admin approves the new one. Units left is the one value that changes without a review.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getProject, liveListings, rememberListings, sample, showListings, type Known, type Project } from "@/lib/data";
import { CHECKS, MAX_DOC_MB, cleanDraft, describe, emptyDraft, fromProject, photoSrc, problems, sameMedia, slugify, toProject, type Draft, type State } from "@/lib/listing";
import { LINKS, embedUrl, type LinkKind, type PropertyMedia } from "@/lib/media";
import type { Builder } from "./builders";
import { payForProperty } from "./coins";
import { preparePhoto, storePhoto } from "./media";
import { DATA_DIR, db, type Queryable } from "./pg";
import { fileType } from "./registrations";
import type { Staff } from "./staff";

interface Row {
  slug: string;
  live: Project | null;
  approved: Draft | null;
  down_reason: string | null;
  draft: Draft | null;
  state: State;
  rev: number;
  notes: Record<string, string>;
  checks: Record<string, { by: string; at: string }>;
  submitted_at: Date | null;
  updated_at: Date;
}
const COLS = "l.slug, l.live, l.approved, l.down_reason, l.draft, l.state, l.rev, l.notes, l.checks, l.submitted_at, l.updated_at";
const J = JSON.stringify;
const current = (r: Row) => r.live ?? sample(r.slug) ?? null;

/* ---------- The list buyers see ---------- */

/** Refreshes this server's copy. A database problem leaves the last known list in place. */
export async function loadListings() {
  try {
    const d = await db();
    const rows = await d.query<Row & { company: string | null }>(`select ${COLS}, c.name as company from listings l left join property_builders p on p.project = l.slug left join builder_companies c on c.id = p.company_id order by l.slug`);
    const media = await d.query<{ project: string; ids: string[] }>("select project, jsonb_agg(id order by position, created_at, id) as ids from property_media where kind = 'photo' group by project");
    const photos = new Map(media.map((m) => [m.project, m.ids.map(photoSrc)]));
    const list = rows.filter((r) => r.live && !r.down_reason).map((r) => {
      const own = photos.get(r.slug);
      return own ? { ...r.live!, image: own[0], gallery: own } : r.live!;
    });
    const down = rows.filter((r) => r.down_reason).map((r) => r.slug);
    rememberListings(new Map(rows.map((r): [string, Known] => [r.slug, current(r) ?? toProject(r.draft ?? emptyDraft(r.slug), r.slug, r.company ?? "")])));
    const next = { list, down };
    if (J(next) !== J(liveListings())) showListings(next);
  } catch (e) {
    console.error("[listings] could not be loaded", (e as Error).message);
  }
}

/* ---------- Shared pieces ---------- */

const log = (q: Queryable, who: { staff?: Staff; builder?: Builder }, action: string, slug: string, data: object = {}) =>
  q.query("insert into activity_log (staff_id, builder_user_id, action, record, data) values ($1,$2,$3,$4,$5::jsonb)", [who.staff?.id ?? null, who.builder?.id ?? null, action, slug, J(data)]);
const version = (q: Queryable, who: { staff?: Staff; builder?: Builder }, slug: string, result: string, data: Draft | null, notes: Record<string, string> = {}) =>
  q.query("insert into listing_versions (slug, result, data, notes, staff_id, builder_user_id) values ($1,$2,$3::jsonb,$4::jsonb,$5,$6)", [slug, result, data && J(data), J(notes), who.staff?.id ?? null, who.builder?.id ?? null]);

/** The builder's own row, locked until the transaction ends. Null when the property is not theirs. */
async function own(q: Queryable, b: Builder, slug: string): Promise<Row | null> {
  const [mine] = await q.query("select 1 from property_builders where project = $1 and company_id = $2", [slug, b.company_id]);
  if (!mine) return null;
  // A built-in property gets its row the first time its builder works on it.
  if (sample(slug)) await q.query("insert into listings (slug) values ($1) on conflict do nothing", [slug]);
  const [r] = await q.query<Row>(`select ${COLS} from listings l where l.slug = $1 for update`, [slug]);
  return r ?? null;
}

/** The form for what is live now, with today's photos, links and units left. Null before the first approval. */
async function formOf(q: Queryable, r: Row): Promise<Draft | null> {
  const p = current(r);
  if (!p) return null;
  const media = await q.query<{ id: string; kind: string; url: string | null }>("select id, kind, url from property_media where project = $1 order by position, created_at, id", [r.slug]);
  const link = (k: LinkKind) => media.find((m) => m.kind === k)?.url ?? "";
  const base = r.approved ?? fromProject(p);
  return {
    ...base,
    units: base.units.map((u) => ({ ...u, left: String(p.units.find((x) => x.slug === u.id)?.unitsLeft ?? u.left) })),
    photos: media.filter((m) => m.kind === "photo").map((m) => m.id), video: link("video"), video3d: link("video3d"), tour: link("tour"),
  };
}

/** Takes out pictures and documents that were not uploaded for this very property. */
async function ownFiles(q: Queryable, slug: string, d: Draft): Promise<Draft> {
  const rows = await q.query<{ id: string; kind: string; name: string }>("select id, kind, name from listing_files where slug = $1 union all select id, 'photo', '' from property_media where project = $1 and kind = 'photo'", [slug]);
  const has = (kind: string) => new Map(rows.filter((r) => r.kind === kind).map((r) => [r.id, r.name]));
  const [photo, plan, doc] = [has("photo"), has("plan"), has("document")];
  return { ...d, photos: d.photos.filter((id) => photo.has(id)), units: d.units.map((u) => (u.plan && !plan.has(u.plan) ? { ...u, plan: "" } : u)), docs: d.docs.filter((x) => doc.has(x.id)).map((x) => ({ ...x, name: doc.get(x.id)! })) };
}

/* ---------- Builder side: every function checks that the property belongs to the company ---------- */

export interface Mine {
  slug: string;
  name: string;
  /** what buyers see now */
  live: Project | null;
  down_reason: string | null;
  state: State;
  cover: string | null;
  enquiries: number;
  likes: number;
  notes: number;
}
export async function myListings(b: Builder): Promise<Mine[]> {
  const rows = await (await db()).query<{ slug: string; enquiries: number; likes: number } & Omit<Row, "slug">>(
    `select p.project as slug, l.live, l.approved, l.down_reason, l.draft, coalesce(l.state, 'none') as state, coalesce(l.notes, '{}') as notes,
       (select count(*) from registrations r join leads x on x.no = r.lead_no where r.company_id = p.company_id and x.project = p.project)::int as enquiries,
       (select count(*) from buyer_likes b where b.project = p.project)::int as likes
     from property_builders p left join listings l on l.slug = p.project where p.company_id = $1 order by p.project`, [b.company_id]);
  return rows.map((r) => {
    const live = getProject(r.slug) ?? null;
    const p = live ?? current(r);
    return { slug: r.slug, name: p?.name ?? r.draft?.name ?? r.slug, live, down_reason: r.down_reason, state: r.state, cover: live?.image ?? (r.draft?.photos[0] ? photoSrc(r.draft.photos[0]) : p?.image ?? null), enquiries: r.enquiries, likes: r.likes, notes: Object.keys(r.notes).length };
  });
}

const MAX_DRAFTS = 50;
export async function createListing(b: Builder, name: string): Promise<{ error: string } | { slug: string }> {
  const base = slugify(name);
  if (base.length < 3) return { error: "Enter the project name." };
  const r = await (await db()).tx(async (q) => {
    await q.query("select pg_advisory_xact_lock(hashtext('listings'))");
    const [c] = await q.query<{ n: number }>("select count(*)::int as n from property_builders p join listings l on l.slug = p.project where p.company_id = $1 and l.live is null", [b.company_id]);
    if (c.n >= MAX_DRAFTS) return { error: `You already have ${MAX_DRAFTS} properties that are not live. Please finish or delete one first.` };
    const taken = new Set((await q.query<{ slug: string }>("select slug from listings union select project from property_builders union select distinct project from leads where project is not null")).map((x) => x.slug));
    let slug = base;
    for (let n = 2; taken.has(slug) || sample(slug); n++) slug = `${base}-${n}`;
    await q.query("insert into listings (slug, draft, state) values ($1,$2::jsonb,'draft')", [slug, J(emptyDraft(name.slice(0, 80)))]);
    await q.query("insert into property_builders (project, company_id) values ($1,$2)", [slug, b.company_id]);
    await log(q, { builder: b }, "listing started", slug);
    return { slug };
  });
  if ("slug" in r) await loadListings();
  return r;
}

export interface Editing {
  slug: string;
  state: State;
  rev: number;
  draft: Draft;
  notes: Record<string, string>;
  /** addresses of units that buyers can already see */
  liveUnits: string[];
  isLive: boolean;
  down_reason: string | null;
  submitted_at: Date | null;
}
export async function openListing(b: Builder, slug: string): Promise<Editing | null> {
  return (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    if (!r) return null;
    const p = current(r);
    return { slug, state: r.state, rev: r.rev, draft: r.draft ?? (await formOf(q, r)) ?? emptyDraft(slug), notes: r.notes, liveUnits: p?.units.map((u) => u.slug) ?? [], isLive: !!p, down_reason: r.down_reason, submitted_at: r.submitted_at };
  });
}

const LOCKED = "This property is in review, so it cannot be changed now.";
/** `rev` is the version the person had open. Someone else's newer changes are never overwritten. */
export async function saveDraft(b: Builder, slug: string, rev: number, input: unknown): Promise<{ error: string } | { rev: number }> {
  return (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    if (!r) return { error: "This property was not found." };
    if (r.state === "review") return { error: LOCKED };
    if (r.rev !== rev) return { error: "Someone in your team changed this property meanwhile. Please reload the page." };
    const draft = await ownFiles(q, slug, cleanDraft(input));
    await q.query("update listings set draft = $2::jsonb, state = case when state = 'returned' then 'returned' else 'draft' end, rev = rev + 1, updated_at = now() where slug = $1", [slug, J(draft)]);
    return { rev: r.rev + 1 };
  });
}

/** A live property keeps its approved version. One that was never live is deleted. */
export async function discardDraft(b: Builder, slug: string): Promise<string | null> {
  const error = await (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    if (!r?.draft) return "There are no changes to delete.";
    if (r.state === "review") return LOCKED;
    if (current(r)) await q.query("update listings set draft = null, state = 'none', notes = '{}', checks = '{}', rev = rev + 1, updated_at = now() where slug = $1", [slug]);
    else {
      await q.query("delete from listings where slug = $1", [slug]);
      await q.query("delete from property_builders where project = $1", [slug]);
    }
    await log(q, { builder: b }, "listing changes deleted", slug);
    return null;
  });
  if (!error) await loadListings();
  return error;
}

export async function submitListing(b: Builder, slug: string, rev: number): Promise<{ error: string; problems?: Record<string, string> } | { name: string }> {
  return (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    if (!r) return { error: "This property was not found." };
    if (r.state === "review") return { error: LOCKED };
    if (r.rev !== rev) return { error: "Someone in your team changed this property meanwhile. Please reload the page." };
    if (!r.draft) return { error: "Nothing was changed." };
    const bad = problems(r.draft);
    if (Object.keys(bad).length) return { error: "Some fields still need your attention.", problems: bad };
    // Only a property that buyers have never seen costs coins, and only the first time it is sent.
    const unpaid = current(r) ? null : await payForProperty(q, b, slug);
    if (unpaid) return { error: unpaid };
    await q.query("update listings set state = 'review', notes = '{}', checks = '{}', rev = rev + 1, submitted_at = now(), submitted_by = $2, updated_at = now() where slug = $1", [slug, b.id]);
    await version(q, { builder: b }, slug, "sent for review", r.draft);
    await log(q, { builder: b }, "listing sent for review", slug);
    return { name: r.draft.name };
  });
}

/** Changes at once, without a review. */
export async function setUnitsLeft(b: Builder, slug: string, unit: string, n: number): Promise<string | null> {
  if (!Number.isInteger(n) || n < 0 || n > 100_000) return "Enter a whole number, 0 or more.";
  const error = await (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    const p = r && current(r);
    const u = p?.units.find((x) => x.slug === unit);
    if (!r || !p || !u) return "This unit was not found.";
    const sum = p.units.reduce((s, x) => s + (x === u ? n : x.unitsLeft), 0);
    if (sum > p.totalUnits) return `The project has ${p.totalUnits} units in all.`;
    const was = u.unitsLeft;
    const live = { ...p, units: p.units.map((x) => (x === u ? { ...x, unitsLeft: n } : x)) };
    const draft = r.draft && { ...r.draft, units: r.draft.units.map((x) => (x.id === unit ? { ...x, left: String(n) } : x)) };
    await q.query("update listings set live = $2::jsonb, draft = $3::jsonb, updated_at = now() where slug = $1", [slug, J(live), draft && J(draft)]);
    await log(q, { builder: b }, "units left changed", slug, { unit, from: was, to: n });
    return null;
  });
  if (!error) await loadListings();
  return error;
}

/* ---------- Files ---------- */

const DOC_DIR = path.join(DATA_DIR, "documents");
const MAX_FILES = 400;
/** Photos and floor plans are pictures for buyers. Documents are kept apart and only the builder and staff can open them. */
/** A "paper" is a document for a property report: it may be added while the property itself is in review. */
export async function addListingFile(b: Builder, slug: string, as: string, name: string, bytes: Buffer): Promise<{ error: string } | { id: string; name: string }> {
  const kind = as === "paper" ? "document" : as;
  if (kind !== "photo" && kind !== "plan" && kind !== "document") return { error: "unknown kind of file" };
  // Before the picture is processed, because that is heavy work.
  const [mine] = await (await db()).query<{ state: State | null; n: number }>("select l.state, (select count(*) from listing_files f where f.slug = p.project)::int as n from property_builders p left join listings l on l.slug = p.project where p.project = $1 and p.company_id = $2", [slug, b.company_id]);
  if (!mine) return { error: "this property was not found" };
  if (mine.state === "review" && as !== "paper") return { error: "this property is in review" };
  if (mine.n >= MAX_FILES) return { error: "this property has too many files. Please ask PropGuroo" };
  let file: { id: string; file: string };
  let ext = "webp";
  if (kind === "document") {
    const type = fileType(bytes);
    if (!type) return { error: "only PDF, JPG and PNG files work" };
    if (bytes.length > MAX_DOC_MB * 1024 * 1024) return { error: `larger than ${MAX_DOC_MB} MB` };
    const id = crypto.randomUUID();
    ext = type;
    file = { id, file: path.join(DOC_DIR, `${id}.${type}`) };
    await fs.mkdir(DOC_DIR, { recursive: true });
    await fs.writeFile(file.file, bytes, { flag: "wx", mode: 0o600 });
  } else {
    const out = await preparePhoto(bytes);
    if (typeof out === "string") return { error: out };
    file = await storePhoto(out);
  }
  const clean = name.replace(/[^\p{L}\p{N}\p{M} ._()-]/gu, "").trim().slice(0, 120) || `file.${ext}`;
  try {
    await (await db()).query("insert into listing_files (id, slug, kind, name, ext, added_by) values ($1,$2,$3,$4,$5,$6)", [file.id, slug, kind, clean, ext, b.id]);
  } catch (e) {
    await fs.unlink(file.file).catch(() => undefined);
    throw e;
  }
  return { id: file.id, name: clean };
}

/** `who` decides what may be opened: a builder only the documents of their own properties, staff all of them. */
export async function readDocument(who: { staff: Staff } | { builder: Builder }, id: string) {
  const d = await db();
  const company = "builder" in who ? who.builder.company_id : null;
  const [f] = await d.query<{ slug: string; name: string; ext: string }>(
    "select f.slug, f.name, f.ext from listing_files f where f.id = $1 and f.kind = 'document' and ($2::uuid is null or exists (select 1 from property_builders p where p.project = f.slug and p.company_id = $2))", [id, company]);
  if (!f) return null;
  const bytes = await fs.readFile(path.join(DOC_DIR, `${id}.${f.ext}`));
  await log(d, "staff" in who ? { staff: who.staff } : { builder: who.builder }, "document opened", f.slug, { name: f.name });
  return { name: `${f.name.replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9 _-]/g, "") || "document"}.${f.ext}`, bytes };
}

/* ---------- Preview ---------- */

export function previewOf(slug: string, company: string, d: Draft, base?: Project | null): { p: Project; media: PropertyMedia } {
  const p = toProject(d, slug, company, base ?? undefined);
  return { p, media: { photos: d.photos.map(photoSrc), links: Object.fromEntries((Object.keys(LINKS) as LinkKind[]).map((k) => [k, embedUrl(k, d[k].trim())]).filter(([, u]) => u)) } };
}
export async function builderPreview(b: Builder, slug: string) {
  return (await db()).tx(async (q) => {
    const r = await own(q, b, slug);
    const d = r && (r.draft ?? (await formOf(q, r)));
    return d ? previewOf(slug, b.company, d, current(r!)) : null;
  });
}

/* ---------- Staff side ---------- */

export async function waitingListings() {
  return (await db()).query<{ slug: string; name: string; company: string; submitted_at: Date; by: string; isLive: boolean; checks: number }>(
    `select l.slug, l.draft->>'name' as name, c.name as company, l.submitted_at, u.name as by, (l.live is not null) as "isLive", (select count(*) from jsonb_object_keys(l.checks))::int as checks
     from listings l join property_builders p on p.project = l.slug join builder_companies c on c.id = p.company_id left join builder_users u on u.id = l.submitted_by where l.state = 'review' order by l.submitted_at`
  ).then((rows) => rows.map((r) => ({ ...r, isLive: r.isLive || !!sample(r.slug) })));
}
export async function countWaiting() {
  return (await waitingListings()).length;
}

export interface Review {
  slug: string;
  company: string | null;
  state: State;
  rev: number;
  draft: Draft | null;
  live: Draft | null;
  checks: Row["checks"];
  submitted_at: Date | null;
  down_reason: string | null;
  history: { id: number; at: Date; result: string; by: string | null; notes: Record<string, string>; data: Draft | null }[];
}
export async function reviewOf(slug: string): Promise<Review | null> {
  const d = await db();
  const [x] = await d.query<Row & { company: string | null }>(`select ${COLS}, c.name as company from listings l left join property_builders p on p.project = l.slug left join builder_companies c on c.id = p.company_id where l.slug = $1`, [slug]);
  if (!x) return null;
  const history = await d.query<Review["history"][number]>("select v.id::int as id, v.at, v.result, coalesce(s.name, u.name) as by, v.notes, v.data from listing_versions v left join staff s on s.id = v.staff_id left join builder_users u on u.id = v.builder_user_id where v.slug = $1 order by v.at desc, v.id desc limit 50", [slug]);
  return { slug, company: x.company, state: x.state, rev: x.rev, draft: x.draft, live: await formOf(d, x), checks: x.checks, submitted_at: x.submitted_at, down_reason: x.down_reason, history };
}
export async function staffPreview(slug: string) {
  const d = await db();
  const [r] = await d.query<Row & { company: string | null }>(`select ${COLS}, c.name as company from listings l left join property_builders p on p.project = l.slug left join builder_companies c on c.id = p.company_id where l.slug = $1 and l.state = 'review'`, [slug]);
  return r?.draft ? previewOf(slug, r.company ?? "", r.draft, current(r)) : null;
}

/** The fields that differ from what is live. */
export function changes(live: Draft, draft: Draft): Map<string, string> {
  const before = new Map(describe(live).map((x) => [x.key, x.value]));
  const same = sameMedia(live, draft);
  const out = new Map<string, string>();
  for (const x of describe(draft)) {
    const old = before.get(x.key);
    const media = (x.key === "photos" && !same.photos) || (x.key === "docs" && !same.docs) || (x.key.startsWith("units.") && !same.plan(x.key.slice(6)));
    if (old !== x.value || media) out.set(x.key, old === undefined ? "New" : old === x.value ? "Different files" : old || "Empty");
    before.delete(x.key);
  }
  return out;
}

async function inReview(q: Queryable, slug: string, rev: number) {
  const [r] = await q.query<Row>(`select ${COLS} from listings l where l.slug = $1 for update`, [slug]);
  return r?.state === "review" && r.rev === rev && r.draft ? r : null;
}
const GONE = "This property is no longer waiting, or it was sent again. Please reload the page.";

/** Any staff member can go through the checklist. Ticks belong to this one submission. */
export async function setCheck(me: Staff, slug: string, rev: number, key: string, on: boolean): Promise<string | null> {
  if (!Object.hasOwn(CHECKS, key)) return "Unknown check.";
  return (await db()).tx(async (q) => {
    const r = await inReview(q, slug, rev);
    if (!r) return GONE;
    const checks = { ...r.checks };
    if (on) checks[key] = { by: me.name, at: new Date().toISOString() };
    else delete checks[key];
    await q.query("update listings set checks = $2::jsonb where slug = $1", [slug, J(checks)]);
    await log(q, { staff: me }, on ? "listing check done" : "listing check undone", slug, { key });
    return null;
  });
}

interface Decision {
  company: string;
  name: string;
}
/** Admin only: the caller checks. */
export async function approveListing(me: Staff, slug: string, rev: number): Promise<{ error: string } | Decision> {
  const out = await (await db()).tx(async (q): Promise<{ error: string } | Decision> => {
    const r = await inReview(q, slug, rev);
    if (!r?.draft) return { error: GONE };
    const missing = Object.keys(CHECKS).filter((k) => !r.checks[k]);
    if (missing.length) return { error: "Finish the checklist first." };
    if (Object.keys(problems(r.draft)).length) return { error: "This property has fields that are not complete. Send it back with a reason." };
    const [c] = await q.query<{ id: string; name: string }>("select c.id, c.name from property_builders p join builder_companies c on c.id = p.company_id where p.project = $1 and c.active", [slug]);
    if (!c) return { error: "This property is no longer linked to an active builder." };
    const d = r.draft;
    const live: Project = { ...toProject(d, slug, c.name, current(r) ?? undefined), verifiedAt: new Date().toISOString() };
    // From now on each unit is known by its public address.
    const approved: Draft = { ...d, units: d.units.map((u, i) => ({ ...u, id: live.units[i].slug })) };
    await q.query("select pg_advisory_xact_lock(hashtext($1))", [`media:${slug}`]);
    await q.query("delete from property_media where project = $1", [slug]);
    await q.query("insert into property_media (id, project, kind, position, added_by) select x.id::uuid, $1, 'photo', x.n, $2 from jsonb_array_elements_text($3::jsonb) with ordinality as x(id, n)", [slug, me.id, J(d.photos)]);
    for (const k of Object.keys(LINKS) as LinkKind[]) if (d[k].trim()) await q.query("insert into property_media (project, kind, url, added_by) values ($1,$2,$3,$4)", [slug, k, d[k].trim(), me.id]);
    await q.query("update listings set live = $2::jsonb, approved = $3::jsonb, draft = null, state = 'none', notes = '{}', checks = '{}', down_reason = null, rev = rev + 1, updated_at = now() where slug = $1", [slug, J(live), J(approved)]);
    await version(q, { staff: me }, slug, "approved", approved);
    await log(q, { staff: me }, "listing approved", slug, { checks: r.checks });
    return { company: c.id, name: live.name };
  });
  if (!("error" in out)) await loadListings();
  return out;
}

export async function returnListing(me: Staff, slug: string, rev: number, input: Record<string, string>): Promise<{ error: string } | (Decision & { notes: Record<string, string> })> {
  return (await db()).tx(async (q) => {
    const r = await inReview(q, slug, rev);
    if (!r?.draft) return { error: GONE };
    const keys = new Set(["units", ...describe(r.draft).map((x) => x.key)]);
    const notes = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v.trim().slice(0, 300)]).filter(([k, v]) => keys.has(k) && v));
    if (!Object.keys(notes).length) return { error: "Write a reason beside at least one field." };
    const [c] = await q.query<{ id: string }>("select company_id as id from property_builders where project = $1", [slug]);
    await q.query("update listings set state = 'returned', notes = $2::jsonb, checks = '{}', rev = rev + 1, updated_at = now() where slug = $1", [slug, J(notes)]);
    await version(q, { staff: me }, slug, "sent back", r.draft, notes);
    await log(q, { staff: me }, "listing sent back", slug, { notes });
    return { company: c?.id ?? "", name: r.draft.name, notes };
  });
}

/** Works at once. Its enquiries stay, and the builder can still change it and send it again. */
export async function takeDown(me: Staff, slug: string, reason: string): Promise<{ error: string } | Decision> {
  if (reason.length < 5) return { error: "Write the reason. The builder will see it." };
  const out = await (await db()).tx(async (q): Promise<{ error: string } | Decision> => {
    if (sample(slug)) await q.query("insert into listings (slug) values ($1) on conflict do nothing", [slug]);
    const [r] = await q.query<Row>(`select ${COLS} from listings l where l.slug = $1 for update`, [slug]);
    const p = r && current(r);
    if (!p || r.down_reason) return { error: "This property is not on the website." };
    await q.query("update listings set down_reason = $2, updated_at = now() where slug = $1", [slug, reason]);
    await version(q, { staff: me }, slug, "taken down", null, { reason });
    await log(q, { staff: me }, "listing taken down", slug, { reason });
    const [c] = await q.query<{ id: string }>("select company_id as id from property_builders where project = $1", [slug]);
    return { company: c?.id ?? "", name: p.name };
  });
  if (!("error" in out)) await loadListings();
  return out;
}
export async function putBack(me: Staff, slug: string): Promise<{ error: string } | Decision> {
  const out = await (await db()).tx(async (q): Promise<{ error: string } | Decision> => {
    const [r] = await q.query<Row>(`select ${COLS} from listings l where l.slug = $1 for update`, [slug]);
    const p = r && current(r);
    if (!p || !r.down_reason) return { error: "This property is already on the website." };
    await q.query("update listings set down_reason = null, updated_at = now() where slug = $1", [slug]);
    await version(q, { staff: me }, slug, "put back on the website", null);
    await log(q, { staff: me }, "listing put back", slug);
    const [c] = await q.query<{ id: string }>("select company_id as id from property_builders where project = $1", [slug]);
    return { company: c?.id ?? "", name: p.name };
  });
  if (!("error" in out)) await loadListings();
  return out;
}

/** For the admin list: on the site, or taken down. */
export async function downListings(): Promise<Map<string, string>> {
  return new Map((await (await db()).query<{ slug: string; down_reason: string }>("select slug, down_reason from listings where down_reason is not null")).map((r) => [r.slug, r.down_reason]));
}

/** For Claude's draft of a property report only. */
export async function readPaper(id: string) {
  const [f] = await (await db()).query<{ ext: string }>("select ext from listing_files where id = $1 and kind = 'document'", [id]);
  if (!f) throw new Error("paper not found");
  return { name: `paper.${f.ext}`, bytes: await fs.readFile(path.join(DOC_DIR, `${id}.${f.ext}`)) };
}
