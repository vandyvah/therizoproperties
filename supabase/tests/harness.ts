/**
 * Database test harness: real Postgres (PGlite, in-process) with small stand-ins for the
 * parts of Supabase the Therizo migrations rely on (auth.uid(), auth.role(), auth.users,
 * storage tables, the anon/authenticated/service_role roles and the legacy tables the
 * new schema extends). Lets the go-live and payment rules be tested without Docker.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = [
  "20261209120000_platform_listings_payments_verification.sql",
  "20261210120000_platform_distressed.sql",
  "20261211120000_platform_sonar.sql",
  "20261211120100_platform_inbox.sql",
  "20261212120000_platform_public_site.sql",
];

const SUPABASE_STANDINS = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;

-- Legacy tables from the live site's migrations that the new schema extends.
create type public.app_role as enum ('admin', 'spc', 'support', 'super_admin');
create table public.user_roles (id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade, role public.app_role not null, unique (user_id, role));
create table public.profiles (id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade, full_name text not null, email text not null,
  phone text, active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.audit_log (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  actor_user_id uuid references auth.users(id), action text not null, target_user_id uuid references auth.users(id), details jsonb);
alter table public.user_roles enable row level security;
alter table public.profiles enable row level security;
alter table public.audit_log enable row level security;
create policy "System can insert audit log" on public.audit_log for insert with check (true);
create policy "own profile" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "edit own profile" on public.profiles for update to authenticated using (user_id = auth.uid());
create function public.handle_new_user() returns trigger language plpgsql security definer as $$ begin return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
`;

const GRANTS = `
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant all on all tables in schema public, storage to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
grant execute on function public.fulfil_order(text, text, text, bigint, text, text, timestamptz, jsonb) to service_role;
grant execute on function public.refresh_listing_status(uuid) to service_role;
grant execute on function public.expire_listings() to service_role;
grant execute on function public.expired_sell_submissions() to service_role;
grant execute on function public.purge_closed_inbox() to service_role;
grant execute on function public.purge_old_outreach() to service_role;
`;

export type Who = "anon" | "service" | { user: string };

export async function createDb() {
  const db = new PGlite();
  await db.exec(SUPABASE_STANDINS);
  for (const m of MIGRATIONS) await db.exec(readFileSync(join(fileURLToPath(new URL("..", import.meta.url)), "migrations", m), "utf8"));
  await db.exec(GRANTS);

  /** Run SQL as a given caller, inside a transaction, the way PostgREST does. */
  async function as<T = Record<string, unknown>>(who: Who, sql: string, params: unknown[] = []): Promise<T[]> {
    return db.transaction(async (tx) => {
      if (who === "service") {
        await tx.exec(`set local role service_role; select set_config('request.jwt.claim.role', 'service_role', true);`);
      } else if (who === "anon") {
        await tx.exec(`set local role anon; select set_config('request.jwt.claim.role', 'anon', true);`);
      } else {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', 'authenticated', true)`, [who.user]);
        await tx.exec(`set local role authenticated;`);
      }
      const r = await tx.query<T>(sql, params);
      return r.rows;
    });
  }

  async function addUser(id: string, opts: { staff?: boolean; meta?: Record<string, unknown> } = {}) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(0, 4)}@test.ng`, opts.meta ?? {}]);
    await db.query(`insert into public.profiles (user_id, full_name, email) values ($1, 'Test', $2) on conflict do nothing`, [id, `${id.slice(0, 4)}@test.ng`]);
    if (opts.staff) await db.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [id]);
  }

  return { db, as, addUser };
}
