/**
 * Local persistence for the pilot: one JSON file (.data/db.json, git-ignored).
 *
 * Every API route goes through the `db` helpers below, never the file itself, so this module
 * can be swapped for Postgres / Payload later without touching the routes. Writes are queued
 * (one at a time) and written atomically (temp file + rename), which is enough for one Node process.
 *
 * NOT for production: no multi-instance locking, no backups, no encryption at rest.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface DbUser {
  id: string;
  name: string;
  /** Checked with a code. This is what opens the account. Missing on accounts from the old login, which nobody can open any more. */
  email?: string;
  /** Typed by the buyer and never checked, so it must not be used to find or open an account. Two accounts can have the same one. */
  phone: string;
  whatsapp?: boolean;
  /** when the buyer accepted the terms and privacy policy */
  consentAt?: string;
  createdAt: string;
}
export interface DbReview {
  id: string;
  project: string;
  userId: string;
  name: string;
  rating: number;
  text: string;
  createdAt: string;
  updatedAt?: string;
}
export interface DbGroup {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  memberIds: string[];
  projects: { slug: string; addedBy: string; addedAt: string }[];
  createdAt: string;
}
export interface DbMessage {
  id: string;
  groupId: string;
  userId: string;
  name: string;
  text: string;
  project?: string;
  /** system line, e.g. "joined the group" */
  event?: boolean;
  createdAt: string;
}
export interface DbWaitlist {
  id: string;
  name: string;
  phone: string;
  email?: string;
  groupSize: string;
  budget: string;
  interest: string;
  userId?: string;
  createdAt: string;
}

export interface Db {
  users: DbUser[];
  /** SHA-256 of the session cookie → whose session it is */
  sessions: Record<string, { userId: string; createdAt: string }>;
  /** project slug → total views */
  views: Record<string, number>;
  /** `${visitorId}:${slug}` → yyyy-mm-dd of the last counted view (one view per visitor per day) */
  viewSeen: Record<string, string>;
  reviews: DbReview[];
  groups: DbGroup[];
  messages: DbMessage[];
  waitlist: DbWaitlist[];
}

const EMPTY = (): Db => ({ users: [], sessions: {}, views: {}, viewSeen: {}, reviews: [], groups: [], messages: [], waitlist: [] });

const DIR = process.env.PG_DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "db.json");

// survive Next dev hot reloads
const g = globalThis as unknown as { __pgDb?: Db; __pgQueue?: Promise<unknown> };

async function load(): Promise<Db> {
  if (g.__pgDb) return g.__pgDb;
  try {
    g.__pgDb = { ...EMPTY(), ...JSON.parse(await fs.readFile(FILE, "utf8")) } as Db;
  } catch {
    g.__pgDb = EMPTY();
  }
  return g.__pgDb;
}

async function persist(db: Db) {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db));
  await fs.rename(tmp, FILE);
}

/** Read-only snapshot. */
export async function read<T>(fn: (db: Db) => T): Promise<T> {
  await (g.__pgQueue ?? Promise.resolve());
  return fn(await load());
}

/** Change the data and save it. Calls run one after another. */
export function write<T>(fn: (db: Db) => T): Promise<T> {
  const run = (g.__pgQueue ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const db = await load();
    const out = fn(db);
    await persist(db);
    return out;
  });
  g.__pgQueue = run;
  return run;
}

export const newId = () => crypto.randomUUID();
export const newCode = () => crypto.randomBytes(6).toString("base64url");
