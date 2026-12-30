/**
 * Permanent record of every enquiry: one JSON line per enquiry in <data dir>/leads.jsonl.
 *
 * The file is append-only and separate from db.json, so nothing else on the site can overwrite it.
 * Enough for one Node process; replace with the leads table when PostgreSQL arrives.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Attribution } from "@/lib/attribution";

export const DATA_DIR = process.env.PG_DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "leads.jsonl");

export interface LeadInput {
  kind: string;
  name: string;
  phone: string;
  project?: string;
  unit?: string;
  service?: string;
  city?: string;
  when?: string;
  message?: string;
  sourcePage?: string;
  attribution: Attribution;
}
export interface Lead extends LeadInput {
  id: string;
  createdAt: string;
  /** true when this phone already enquired about the same thing; `id` is the first enquiry's id */
  repeat: boolean;
}

// survive Next dev hot reloads
const g = globalThis as unknown as { __pgLeadIds?: Map<string, string>; __pgLeadQueue?: Promise<unknown> };

/** One buyer phone = one lead per project (or service, city, enquiry type). */
const keyOf = (l: LeadInput) => `${l.phone}:${l.project ?? l.service ?? l.city ?? l.kind}`;

async function knownIds() {
  if (g.__pgLeadIds) return g.__pgLeadIds;
  const ids = new Map<string, string>();
  let raw = "";
  try {
    raw = await fs.readFile(FILE, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  for (const line of raw.split("\n")) {
    if (!line) continue;
    try {
      const l = JSON.parse(line) as Lead;
      if (!ids.has(keyOf(l))) ids.set(keyOf(l), l.id);
    } catch {
      console.error("[lead] skipped an unreadable line in leads.jsonl");
    }
  }
  return (g.__pgLeadIds = ids);
}

/** Resolves only once the enquiry is on disk. Saves run one after another. */
export function saveLead(input: LeadInput): Promise<Lead> {
  const run = (g.__pgLeadQueue ?? Promise.resolve()).catch(() => undefined).then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const ids = await knownIds();
    const first = ids.get(keyOf(input));
    const lead: Lead = { id: first ?? crypto.randomUUID(), createdAt: new Date().toISOString(), repeat: !!first, ...input };
    const file = await fs.open(FILE, "a", 0o600);
    try {
      // The leading newline keeps this enquiry readable even if an earlier write was cut short.
      await file.appendFile(`\n${JSON.stringify(lead)}\n`);
      await file.sync();
    } finally {
      await file.close();
    }
    if (!first) ids.set(keyOf(input), lead.id);
    return lead;
  });
  g.__pgLeadQueue = run;
  return run;
}
