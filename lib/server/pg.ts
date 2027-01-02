/**
 * PostgreSQL for leads and staff.
 *
 * DATABASE_URL set   → the hosted PostgreSQL server (use this in production).
 * DATABASE_URL empty → PostgreSQL embedded in this process, stored in <data dir>/pg. The SQL is the same,
 *                      but only ONE process may use that folder and it has no backups of its own.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const DATA_DIR = process.env.PG_DATA_DIR || path.join(process.cwd(), ".data");

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}
export interface Database extends Queryable {
  /** Everything inside is saved together, or not at all. */
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
}

const SCHEMA = `
create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin','bdm')),
  areas jsonb not null default '[]',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists login_codes (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  tries int not null default 0,
  sent_at timestamptz not null default now(),
  sent_count int not null default 1,
  window_at timestamptz not null default now()
);
create table if not exists staff_sessions (
  token_hash text primary key,
  staff_id uuid not null references staff(id),
  expires_at timestamptz not null
);
create table if not exists leads (
  no bigint generated always as identity (start with 1001) primary key,
  name text not null,
  phone_enc text not null,
  phone_hash text not null,
  subject text not null,
  kind text not null,
  source text not null,
  project text,
  unit text,
  service text,
  city text,
  message text,
  source_page text,
  attribution jsonb not null default '{}',
  consent text not null,
  stage text not null default 'New',
  lost_reason text,
  staff_id uuid references staff(id),
  visit_at timestamptz,
  next_at timestamptz,
  first_call_at timestamptz,
  created_at timestamptz not null default now(),
  unique (phone_hash, subject)
);
create index if not exists leads_staff on leads (staff_id, next_at);
create index if not exists leads_created on leads (created_at);
create table if not exists lead_events (
  id bigint generated always as identity primary key,
  lead_no bigint not null references leads(no),
  staff_id uuid references staff(id),
  type text not null,
  data jsonb not null default '{}',
  at timestamptz not null default now()
);
create index if not exists lead_events_lead on lead_events (lead_no, at);
create table if not exists activity_log (
  id bigint generated always as identity primary key,
  staff_id uuid references staff(id),
  action text not null,
  record text,
  data jsonb not null default '{}',
  at timestamptz not null default now()
);
create index if not exists activity_action on activity_log (action, at);
-- sales forecast, deal value (in lakh) and booking time
alter table leads add column if not exists forecast text check (forecast in ('bucket','commit'));
alter table leads add column if not exists forecast_month date;
alter table leads add column if not exists deal_lakh numeric(12,2) check (deal_lakh > 0);
alter table leads add column if not exists booked_at timestamptz;
update leads l set booked_at = e.at from (select lead_no, max(at) as at from lead_events where type = 'call' and data->>'to' = 'Booked' group by 1) e
  where e.lead_no = l.no and l.stage = 'Booked' and l.booked_at is null;
create table if not exists targets (
  staff_id uuid not null references staff(id),
  month date not null,
  bookings int not null check (bookings >= 0),
  value_lakh numeric(12,2) not null check (value_lakh >= 0),
  primary key (staff_id, month)
);
create table if not exists app_keys (
  app text primary key,
  data_enc text not null,
  shown jsonb not null,
  updated_by uuid not null references staff(id),
  updated_at timestamptz not null default now()
);
create table if not exists property_media (
  id uuid primary key default gen_random_uuid(),
  project text not null,
  kind text not null check (kind in ('photo','video','video3d','tour')),
  url text,
  position int not null default 0,
  added_by uuid not null references staff(id),
  created_at timestamptz not null default now(),
  check ((kind = 'photo') = (url is null))
);
create index if not exists property_media_project on property_media (project, position);
create unique index if not exists property_media_one_link on property_media (project, kind) where kind <> 'photo';
-- leads from Meta and Google forms, kept here until they are in the CRM
create table if not exists ad_leads (
  provider text not null check (provider in ('meta','google')),
  ext_id text not null,
  state text not null check (state in ('waiting','saved','test','problem')),
  data_enc text,
  problem text,
  tries int not null default 0,
  next_try timestamptz not null default now() + interval '1 minute',
  lead_no bigint references leads(no),
  received_at timestamptz not null default now(),
  done_at timestamptz,
  primary key (provider, ext_id)
);
create index if not exists ad_leads_waiting on ad_leads (next_try) where state = 'waiting';
-- builder portal
create table if not exists builder_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  agreement_date date not null,
  dispute_hours int not null default 48,
  credit_days int not null default 90,
  silence_accepts boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists builder_companies_name on builder_companies (lower(name)) where active;
create table if not exists builder_users (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references builder_companies(id),
  name text not null,
  email text not null unique,
  role text not null check (role in ('owner','member')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists builder_sessions (
  token_hash text primary key,
  user_id uuid not null references builder_users(id),
  expires_at timestamptz not null
);
create table if not exists property_builders (
  project text primary key,
  company_id uuid not null references builder_companies(id)
);
create table if not exists registrations (
  lead_no bigint primary key references leads(no),
  company_id uuid not null references builder_companies(id),
  status text not null default 'waiting' check (status in ('waiting','accepted','disputed','closed')),
  consent text not null,
  sent_at timestamptz not null default now(),
  seen_at timestamptz,
  due_at timestamptz not null,
  decided_at timestamptz,
  decided_by uuid references builder_users(id),
  by_silence boolean not null default false,
  opened_at timestamptz,
  credit_until timestamptz,
  disputed_at timestamptz,
  disputed_by uuid references builder_users(id),
  proof_date date,
  proof_note text,
  proof_file text,
  ruling text,
  ruled_by uuid references staff(id),
  visit_ok_at timestamptz
);
create index if not exists registrations_company on registrations (company_id, status, sent_at);
alter table activity_log add column if not exists builder_user_id uuid references builder_users(id);
-- the signed agreement with the builder, and the commission it names
alter table builder_companies add column if not exists commission_pct numeric(5,2) check (commission_pct > 0);
alter table builder_companies add column if not exists agreement_file text;
create table if not exists bookings (
  lead_no bigint primary key references leads(no),
  company_id uuid references builder_companies(id),
  project text,
  unit text,
  home text not null default '',
  price_lakh numeric(12,2) check (price_lakh > 0),
  booked_on date not null,
  state text not null default 'waiting' check (state in ('waiting','confirmed','cancelled')),
  problem text,
  cancel_reason text,
  rev int not null default 1,
  staff_id uuid references staff(id),
  builder_user_id uuid references builder_users(id),
  confirmed_at timestamptz,
  commission text not null default 'due' check (commission in ('due','claimed','paid')),
  commission_rs numeric(14,0) check (commission_rs > 0),
  claimed_on date,
  paid_on date,
  created_at timestamptz not null default now()
);
create index if not exists bookings_company on bookings (company_id, state);
-- leads that were booked before this table existed
insert into bookings (lead_no, company_id, project, unit, price_lakh, booked_on, state, confirmed_at)
  select l.no, r.company_id, l.project, l.unit, l.deal_lakh, (coalesce(l.booked_at, l.created_at) at time zone 'Asia/Kolkata')::date, 'confirmed', coalesce(l.booked_at, l.created_at)
  from leads l left join registrations r on r.lead_no = l.no and r.status = 'accepted' where l.stage = 'Booked' on conflict do nothing;
-- listings: what buyers see (live), the form it came from (approved) and the change being worked on (draft)
create table if not exists listings (
  slug text primary key,
  live jsonb,
  approved jsonb,
  down_reason text,
  draft jsonb,
  state text not null default 'none' check (state in ('none','draft','review','returned')),
  rev int not null default 0,
  notes jsonb not null default '{}',
  checks jsonb not null default '{}',
  submitted_at timestamptz,
  submitted_by uuid references builder_users(id),
  updated_at timestamptz not null default now(),
  check ((state = 'none') = (draft is null))
);
create table if not exists listing_files (
  id uuid primary key,
  slug text not null,
  kind text not null check (kind in ('photo','plan','document')),
  name text not null,
  ext text not null,
  added_by uuid not null references builder_users(id),
  created_at timestamptz not null default now()
);
create index if not exists listing_files_slug on listing_files (slug);
create table if not exists listing_versions (
  id bigint generated always as identity primary key,
  slug text not null,
  result text not null,
  data jsonb,
  notes jsonb not null default '{}',
  staff_id uuid references staff(id),
  builder_user_id uuid references builder_users(id),
  at timestamptz not null default now()
);
create index if not exists listing_versions_slug on listing_versions (slug, at);
-- property reports. The content is what the PDF shows; the hints are Claude's notes for the team
create table if not exists property_reports (
  id uuid primary key,
  no bigint generated always as identity (start with 101) unique,
  company_id uuid not null references builder_companies(id),
  builder_user_id uuid not null references builder_users(id),
  project text not null,
  about jsonb not null,
  phone_enc text not null,
  papers jsonb not null,
  state text not null default 'drafting' check (state in ('drafting','checking','ready','failed')),
  run uuid,
  run_at timestamptz,
  draft_error text,
  content jsonb not null,
  hints jsonb,
  rev int not null default 0,
  approved_at timestamptz,
  approved_by uuid references staff(id),
  sent_at timestamptz,
  sent_by uuid references staff(id),
  fail_reason text,
  created_at timestamptz not null default now()
);
create index if not exists property_reports_company on property_reports (company_id, no);
-- builder coins: the balance is the sum of the entries. Amounts that admin never changed are in lib/coins.ts
create table if not exists coin_rules (
  kind text primary key,
  amount int not null check (amount >= 0)
);
create table if not exists buyer_likes (
  buyer text not null,
  project text not null,
  at timestamptz not null default now(),
  primary key (buyer, project)
);
create index if not exists buyer_likes_project on buyer_likes (project);
do $$ begin
  if to_regclass('coin_entries') is null then
    create table coin_entries (
      id bigint generated always as identity primary key,
      company_id uuid not null references builder_companies(id),
      kind text not null,
      amount int not null check (amount <> 0),
      ref text not null,
      key text not null unique,
      project text,
      note text,
      staff_id uuid references staff(id),
      builder_user_id uuid references builder_users(id),
      at timestamptz not null default now()
    );
    create index coin_entries_company on coin_entries (company_id, id);
    create index coin_entries_ref on coin_entries (ref);
    -- builders who joined before coins existed get their welcome coins once, here
    insert into coin_entries (company_id, kind, amount, ref, key) select id, 'signup', 500, 'signup:' || id, 'signup:' || id || '#0' from builder_companies where active;
  end if;
end $$;
`;

async function connect(): Promise<Database> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    pool.on("error", (e) => console.error("[db]", e.message));
    await pool.query(SCHEMA);
    return {
      query: async <T>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[],
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const out = await fn({ query: async <T>(sql: string, params?: unknown[]) => (await c.query(sql, params)).rows as T[] });
          await c.query("commit");
          return out;
        } catch (e) {
          await c.query("rollback").catch(() => undefined);
          throw e;
        } finally {
          c.release();
        }
      },
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  await fs.mkdir(DATA_DIR, { recursive: true });
  const lite = await PGlite.create(path.join(DATA_DIR, "pg"));
  await lite.exec(SCHEMA);
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await lite.query<T>(sql, params)).rows,
    tx: (fn) => lite.transaction((t) => fn({ query: async <T>(sql: string, params?: unknown[]) => (await t.query<T>(sql, params)).rows })),
  };
}

// one connection per process, kept across Next dev hot reloads
const g = globalThis as unknown as { __pgSql?: Promise<Database>; __pgKey?: Promise<Buffer> };

export function db(): Promise<Database> {
  return (g.__pgSql ??= connect().catch((e) => {
    g.__pgSql = undefined; // try again on the next request
    throw e;
  }));
}

/* ---------- Phone numbers and app keys: encrypted. A separate one-way hash finds duplicate phone numbers. ---------- */

async function loadKey(): Promise<Buffer> {
  const env = process.env.PHONE_KEY;
  if (env) {
    if (!/^[0-9a-f]{64}$/i.test(env)) throw new Error("PHONE_KEY must be 64 hex characters");
    return Buffer.from(env, "hex");
  }
  // A hosted database outlives this server's disk, so its key must be kept with the other secrets.
  if (process.env.DATABASE_URL) throw new Error("Set PHONE_KEY when DATABASE_URL is set");
  const file = path.join(DATA_DIR, "phone.key");
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.writeFile(file, crypto.randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
  return Buffer.from((await fs.readFile(file, "utf8")).trim(), "hex");
}
const key = () =>
  (g.__pgKey ??= loadKey().catch((e) => {
    g.__pgKey = undefined;
    throw e;
  }));

export async function keyedHash(value: string) {
  return crypto.createHmac("sha256", await key()).update(value).digest("hex");
}
export async function encrypt(text: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", await key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export async function decrypt(value: string) {
  const b = Buffer.from(value, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", await key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
