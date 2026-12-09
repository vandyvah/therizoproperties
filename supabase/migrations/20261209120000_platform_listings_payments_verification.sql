-- Therizo platform, Phase 2: listers, listings, verification, plans and payments.
--
-- The rules that matter are enforced here, not in the app:
--   * A listing is public only while it is live AND currently verified AND covered by an
--     active paid (or staff-granted sponsored) entitlement AND not expired.
--   * Only the server (service role: the Paystack webhook) records payments and
--     entitlements. Signed-in users can read their own, never write them.
--   * Listers can move their own listing only between draft, submitted and withdrawn.
--     "live" is set only by refresh_listing_status(), which re-checks the rules.
--   * Verification events are append-only.
-- Old tables (properties, leads, deals, ...) are left untouched.

-- ---------------------------------------------------------------- types
create type public.account_type as enum ('agent', 'developer', 'owner');
create type public.listing_source as enum ('lister', 'therizo_owned', 'sonar_consented');
create type public.listing_purpose as enum ('buy', 'rent');
create type public.listing_kind as enum (
  'detached-duplex', 'semi-detached-duplex', 'terrace', 'apartment', 'penthouse', 'bungalow', 'land'
);
create type public.listing_status as enum (
  'draft', 'submitted', 'in_verification', 'approved', 'live', 'expired', 'rejected', 'withdrawn', 'sold'
);
create type public.verification_outcome as enum ('pending', 'approved', 'rejected', 'needs_info');
create type public.check_result as enum ('pending', 'passed', 'noted', 'failed', 'not_applicable');
create type public.plan_kind as enum ('verification', 'listing', 'boost', 'subscription');
create type public.order_status as enum ('pending', 'paid', 'failed', 'abandoned');

-- ---------------------------------------------------------------- helpers
-- Staff = any existing back-office role (admin, super_admin, spc, support).
create or replace function public.is_staff(_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _uid)
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- profiles (extended)
alter table public.profiles
  add column if not exists account_type public.account_type,
  add column if not exists company text,
  add column if not exists city text,
  add column if not exists agent_reg_body text,
  add column if not exists agent_reg_number text,
  add column if not exists phone_verified_at timestamptz,
  add column if not exists email_verified_at timestamptz;

-- New sign-ups carry their account type and phone in user metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, full_name, email, phone, account_type, company)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), new.email),
    new.email,
    nullif(new.raw_user_meta_data->>'phone', ''),
    case when new.raw_user_meta_data->>'account_type' in ('agent', 'developer', 'owner')
         then (new.raw_user_meta_data->>'account_type')::public.account_type end,
    nullif(new.raw_user_meta_data->>'company', '')
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

-- Users may edit their own profile, but never mark their own phone or email as verified.
create or replace function public.guard_profile_verification()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.role() = 'authenticated' and not public.is_staff() then
    if new.phone_verified_at is distinct from old.phone_verified_at
       or new.email_verified_at is distinct from old.email_verified_at then
      raise exception 'Verification dates are set by the server only';
    end if;
    if new.phone is distinct from old.phone then
      new.phone_verified_at := null;  -- a changed number must be verified again
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard_verification before update on public.profiles
  for each row execute function public.guard_profile_verification();

-- ---------------------------------------------------------------- places
create table public.cities (
  slug text primary key,
  name text not null,
  state text not null,
  status text not null default 'coming-soon' check (status in ('live', 'coming-soon'))
);
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  city_slug text not null references public.cities(slug),
  slug text not null,
  name text not null,
  lat double precision,
  lng double precision,
  min_listings_to_index int not null default 2,
  unique (city_slug, slug)
);
alter table public.cities enable row level security;
alter table public.areas enable row level security;
create policy "places are public" on public.cities for select using (true);
create policy "areas are public" on public.areas for select using (true);
create policy "staff manage cities" on public.cities for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage areas" on public.areas for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- listings
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  short_id text not null unique default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  lister_id uuid references auth.users(id) on delete set null,
  source public.listing_source not null default 'lister',
  title text not null check (char_length(title) between 10 and 120),
  slug text not null,
  purpose public.listing_purpose not null,
  kind public.listing_kind not null,
  price_ngn bigint not null check (price_ngn > 0),
  price_period text not null default 'total' check (price_period in ('total', 'per-year')),
  bedrooms smallint check (bedrooms between 0 and 30),
  bathrooms smallint check (bathrooms between 0 and 30),
  size_sqm int check (size_sqm > 0),
  plot_sqm int check (plot_sqm > 0),
  parking smallint check (parking between 0 and 50),
  furnishing text check (furnishing in ('furnished', 'semi-furnished', 'unfurnished')),
  completion text check (completion in ('completed', 'off-plan')),
  title_type text not null,
  features text[] not null default '{}',
  description text not null default '',
  address_line text,                       -- private: shown to staff only
  city_slug text not null references public.cities(slug),
  area_id uuid not null references public.areas(id),
  lat double precision,
  lng double precision,
  status public.listing_status not null default 'draft',
  submitted_at timestamptz,
  verified_at timestamptz,
  live_since timestamptz,
  expires_at timestamptz,
  featured_until timestamptz,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_status_idx on public.listings (status, city_slug);
create index listings_lister_idx on public.listings (lister_id);
create trigger listings_touch before update on public.listings
  for each row execute function public.touch_updated_at();

create table public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  path text not null,                      -- storage path in the public listing-media bucket
  alt text not null default '',
  position smallint not null default 0,
  origin text not null check (origin in ('lister', 'staff')),   -- never scraped
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index listing_media_listing_idx on public.listing_media (listing_id, position);

create table public.listing_documents (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  doc_type text not null check (doc_type in (
    'title', 'survey_plan', 'id', 'mandate', 'building_approval', 'receipt', 'other')),
  path text not null,                      -- storage path in the PRIVATE listing-documents bucket
  file_name text not null,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- verification
create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  cycle int not null default 1,
  outcome public.verification_outcome not null default 'pending',
  reason text,
  reviewer_id uuid references auth.users(id),
  reviewer_label text,                     -- public: role + initials, e.g. "Verification officer, A.A."
  decided_at timestamptz,
  reverify_due date,
  created_at timestamptz not null default now(),
  unique (listing_id, cycle)
);

create table public.verification_checks (
  id uuid primary key default gen_random_uuid(),
  verification_id uuid not null references public.verifications(id) on delete cascade,
  check_key text not null check (check_key in ('title', 'registry', 'survey', 'identity', 'inspection', 'encumbrance')),
  result public.check_result not null default 'pending',
  reference text,                          -- e.g. title reference, AGIS file number (staff only)
  public_detail text,                      -- what the public report may say
  notes text,                              -- private staff notes
  checked_by uuid references auth.users(id),
  checked_at timestamptz,
  unique (verification_id, check_key)
);

create table public.verification_events (
  id bigint generated always as identity primary key,
  listing_id uuid not null references public.listings(id) on delete cascade,
  verification_id uuid references public.verifications(id) on delete cascade,
  actor_id uuid references auth.users(id),
  kind text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create or replace function public.forbid_change()
returns trigger language plpgsql as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger verification_events_append_only before update or delete on public.verification_events
  for each row execute function public.forbid_change();

-- ---------------------------------------------------------------- plans and money
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind public.plan_kind not null,
  name text not null,
  summary text not null default '',
  price_ngn bigint not null check (price_ngn >= 0),
  duration_days int check (duration_days > 0),
  included_listings int,
  active boolean not null default true,
  sort smallint not null default 0,
  updated_at timestamptz not null default now()
);
create trigger plans_touch before update on public.plans for each row execute function public.touch_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  listing_id uuid references public.listings(id) on delete set null,
  reference text not null unique,          -- our reference, sent to Paystack
  status public.order_status not null default 'pending',
  amount_ngn bigint not null check (amount_ngn > 0),
  currency text not null default 'NGN',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create table public.order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  plan_code text not null,
  plan_kind public.plan_kind not null,
  duration_days int,
  amount_ngn bigint not null check (amount_ngn >= 0)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  provider text not null default 'paystack',
  reference text not null,
  status text not null check (status in ('success', 'failed', 'abandoned', 'reversed')),
  amount_kobo bigint not null,
  currency text not null,
  channel text,
  paid_at timestamptz,
  raw jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (provider, reference)
);
create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete cascade,
  user_id uuid references auth.users(id),
  kind public.plan_kind not null,
  plan_code text,
  -- Listing and boost periods are bought ahead and start when the listing is verified:
  -- starts_at/ends_at stay null until then, duration_days says how long they run.
  starts_at timestamptz,
  ends_at timestamptz,
  duration_days int,
  used_at timestamptz,                     -- verification fee: set when a verification cycle uses it
  source text not null check (source in ('payment', 'sponsored')),
  order_id uuid references public.orders(id),
  granted_by uuid references auth.users(id),
  note text,
  created_at timestamptz not null default now()
);
create index entitlements_listing_idx on public.entitlements (listing_id, kind, ends_at);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  order_id uuid not null unique references public.orders(id),
  user_id uuid not null references auth.users(id),
  total_ngn bigint not null,
  issued_at timestamptz not null default now()
);
create sequence public.invoice_seq start 1001;

create table public.webhook_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_id text not null,                  -- provider's id; replays hit the unique key
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text,
  unique (provider, event_id)
);

-- Phone verification codes (sent by SMS through Termii). Only the server reads them.
create table public.phone_otps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phone text not null,
  code_hash text not null,
  attempts smallint not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index phone_otps_user_idx on public.phone_otps (user_id, created_at desc);

-- Messages the platform sends (email/SMS), for the Command Center and for tests.
create table public.notifications_log (
  id bigint generated always as identity primary key,
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  recipient text not null,
  template text not null,
  status text not null check (status in ('sent', 'failed', 'logged')),
  provider_id text,
  error text,
  related_id uuid,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- the go-live rule
create or replace function public.listing_verified_now(_listing uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select v.outcome = 'approved' and coalesce(v.reverify_due, current_date) >= current_date
    from public.verifications v
    where v.listing_id = _listing
    order by v.cycle desc limit 1
  ), false)
$$;

create or replace function public.listing_paid_until(_listing uuid)
returns timestamptz language sql stable security definer set search_path = public as $$
  select max(e.ends_at) from public.entitlements e
  where e.listing_id = _listing and e.kind = 'listing'
    and e.starts_at <= now() and e.ends_at > now()
$$;

create or replace function public.listing_verification_fee_available(_listing uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.entitlements e
                 where e.listing_id = _listing and e.kind = 'verification' and e.used_at is null)
$$;

create or replace function public.listing_is_public(l public.listings)
returns boolean language sql stable security definer set search_path = public as $$
  select l.status = 'live'
     and public.listing_verified_now(l.id)
     and public.listing_paid_until(l.id) is not null
     and (l.expires_at is null or l.expires_at > now())
$$;

-- Moves a listing to live / approved / expired from the facts. The only way to "live".
create or replace function public.refresh_listing_status(_listing uuid)
returns public.listing_status language plpgsql security definer set search_path = public as $$
declare
  l public.listings;
  paid timestamptz;
  verified boolean;
  next_status public.listing_status;
begin
  select * into l from public.listings where id = _listing for update;
  if not found then raise exception 'listing not found'; end if;
  if l.status in ('withdrawn', 'sold', 'rejected', 'draft') then return l.status; end if;

  verified := public.listing_verified_now(_listing);
  if verified then
    -- Start any listing/boost periods that were paid for ahead of verification.
    update public.entitlements set starts_at = now(), ends_at = now() + make_interval(days => duration_days)
    where listing_id = _listing and kind in ('listing', 'boost') and starts_at is null and duration_days is not null;
  end if;
  paid := public.listing_paid_until(_listing);

  if verified and paid is not null then
    next_status := 'live';
  elsif verified then
    next_status := case when l.status = 'live' then 'expired' else 'approved' end;
  else
    next_status := l.status;
    if l.status = 'live' then next_status := 'expired'; end if;
  end if;

  perform set_config('therizo.status_by_system', 'on', true);
  update public.listings set
    status = next_status,
    expires_at = case when next_status = 'live' then paid else expires_at end,
    live_since = case when next_status = 'live' and l.status <> 'live' then now() else live_since end,
    featured_until = (select max(e.ends_at) from public.entitlements e
                      where e.listing_id = _listing and e.kind = 'boost' and e.ends_at > now())
  where id = _listing;
  perform set_config('therizo.status_by_system', 'off', true);
  return next_status;
end $$;

-- Status guard: who may set which status.
create or replace function public.guard_listing_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare by_system boolean := coalesce(current_setting('therizo.status_by_system', true), 'off') = 'on';
begin
  if tg_op = 'INSERT' then
    if new.status = 'live' and not by_system then
      raise exception 'A listing cannot be created live';
    end if;
    if auth.role() = 'authenticated' and not public.is_staff() then
      if new.status not in ('draft', 'submitted') then raise exception 'New listings start as draft'; end if;
      if new.lister_id is distinct from auth.uid() then raise exception 'Not your listing'; end if;
      if new.source <> 'lister' or new.is_sample then raise exception 'Not allowed'; end if;
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'live' and not by_system then
      raise exception 'Only the go-live check can make a listing live';
    end if;
    if auth.role() = 'authenticated' and not public.is_staff() and not by_system then
      if not (
        (old.status = 'draft' and new.status = 'submitted') or
        (old.status in ('submitted', 'rejected') and new.status = 'draft') or
        (new.status = 'withdrawn' and old.status not in ('sold')) or
        (old.status = 'withdrawn' and new.status = 'draft')
      ) then
        raise exception 'Status change % -> % is not allowed', old.status, new.status;
      end if;
    end if;
    if new.status = 'submitted' then new.submitted_at := now(); end if;
  end if;

  -- Listers can't edit system fields.
  if auth.role() = 'authenticated' and not public.is_staff() and not by_system then
    if new.verified_at is distinct from old.verified_at or new.expires_at is distinct from old.expires_at
       or new.featured_until is distinct from old.featured_until or new.live_since is distinct from old.live_since
       or new.lister_id is distinct from old.lister_id or new.source is distinct from old.source
       or new.is_sample is distinct from old.is_sample then
      raise exception 'System fields are set by Therizo only';
    end if;
    -- Editing a verified listing's facts sends it back for checking.
    if old.status in ('in_verification', 'approved', 'live', 'expired')
       and (new.price_ngn, new.title_type, new.area_id, new.kind, new.purpose, new.plot_sqm, new.size_sqm)
           is distinct from (old.price_ngn, old.title_type, old.area_id, old.kind, old.purpose, old.plot_sqm, old.size_sqm) then
      raise exception 'Verified details can only be changed by Therizo staff. Contact us to update them.';
    end if;
  end if;
  return new;
end $$;
create trigger listings_guard_status before insert or update on public.listings
  for each row execute function public.guard_listing_status();

-- ---------------------------------------------------------------- RLS
alter table public.listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.listing_documents enable row level security;
alter table public.verifications enable row level security;
alter table public.verification_checks enable row level security;
alter table public.verification_events enable row level security;
alter table public.plans enable row level security;
alter table public.orders enable row level security;
alter table public.order_lines enable row level security;
alter table public.payments enable row level security;
alter table public.entitlements enable row level security;
alter table public.invoices enable row level security;
alter table public.webhook_events enable row level security;
alter table public.phone_otps enable row level security;
alter table public.notifications_log enable row level security;
alter table public.settings enable row level security;

-- listings
create policy "public sees live, verified, paid listings" on public.listings
  for select using (public.listing_is_public(listings));
create policy "listers see their own" on public.listings
  for select to authenticated using (lister_id = auth.uid());
create policy "staff see all listings" on public.listings
  for select to authenticated using (public.is_staff());
create policy "listers create their own" on public.listings
  for insert to authenticated with check (lister_id = auth.uid());
create policy "listers edit their own" on public.listings
  for update to authenticated using (lister_id = auth.uid()) with check (lister_id = auth.uid());
create policy "staff edit listings" on public.listings
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "listers delete own drafts" on public.listings
  for delete to authenticated using (lister_id = auth.uid() and status = 'draft');

-- media: public for public listings; owner and staff manage
create policy "media of public listings" on public.listing_media for select using (
  exists (select 1 from public.listings l where l.id = listing_id and public.listing_is_public(l)));
create policy "owner and staff see media" on public.listing_media for select to authenticated using (
  public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "owner adds media" on public.listing_media for insert to authenticated with check (
  (origin = 'lister' and uploaded_by = auth.uid()
    and exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()))
  or (origin = 'staff' and public.is_staff()));
create policy "owner and staff edit media" on public.listing_media for update to authenticated using (
  public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "owner and staff remove media" on public.listing_media for delete to authenticated using (
  public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));

-- private documents: owner and staff only
create policy "owner and staff see documents" on public.listing_documents for select to authenticated using (
  public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "owner adds documents" on public.listing_documents for insert to authenticated with check (
  uploaded_by = auth.uid() and exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "owner removes documents before verification" on public.listing_documents for delete to authenticated using (
  exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid() and l.status in ('draft', 'submitted')));

-- verification: staff write; listers read their own outcome; public reads via the summary view
create policy "staff manage verifications" on public.verifications for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "listers see their verifications" on public.verifications for select to authenticated using (
  exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "staff manage checks" on public.verification_checks for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff read events" on public.verification_events for select to authenticated using (public.is_staff());
create policy "staff add events" on public.verification_events for insert to authenticated
  with check (public.is_staff() and actor_id = auth.uid());

-- plans: everyone reads active plans; staff edit
create policy "active plans are public" on public.plans for select using (active or public.is_staff());
create policy "staff manage plans" on public.plans for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- money: read your own; NO client writes at all (the server uses the service role)
create policy "read own orders" on public.orders for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "read own order lines" on public.order_lines for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "read own payments" on public.payments for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "read own entitlements" on public.entitlements for select to authenticated using (
  user_id = auth.uid() or public.is_staff()
  or exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create policy "read own invoices" on public.invoices for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "staff read webhooks" on public.webhook_events for select to authenticated using (public.is_staff());
create policy "staff read notifications" on public.notifications_log for select to authenticated using (public.is_staff());
create policy "settings are public" on public.settings for select using (true);
create policy "staff edit settings" on public.settings for all to authenticated using (public.is_staff()) with check (public.is_staff());
-- phone_otps: no policies → only the service role can touch it.

-- Public verification summary: only what was checked, by whom (role + initials) and when.
create or replace view public.listing_verification_public
with (security_invoker = false) as
select l.id as listing_id, v.decided_at as verified_on, v.reviewer_label, v.reverify_due,
       c.check_key, c.result, c.public_detail
from public.listings l
join lateral (
  select * from public.verifications v where v.listing_id = l.id and v.outcome = 'approved'
  order by v.cycle desc limit 1
) v on true
join public.verification_checks c on c.verification_id = v.id
where public.listing_is_public(l);
grant select on public.listing_verification_public to anon, authenticated;

-- ---------------------------------------------------------------- audit: staff writes
alter table public.audit_log
  add column if not exists entity text,
  add column if not exists entity_id uuid;
drop policy if exists "System can insert audit log" on public.audit_log;
create policy "staff write their own audit entries" on public.audit_log
  for insert to authenticated with check (public.is_staff() and actor_user_id = auth.uid());
create policy "staff read audit log" on public.audit_log
  for select to authenticated using (public.is_staff());

create or replace function public.audit_staff_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.role() = 'authenticated' and public.is_staff() then
    insert into public.audit_log (actor_user_id, action, entity, entity_id, details)
    values (auth.uid(), lower(tg_op) || ' ' || tg_table_name, tg_table_name,
            coalesce((to_jsonb(new)->>'id')::uuid, (to_jsonb(old)->>'id')::uuid),
            jsonb_build_object('new', to_jsonb(new), 'old', to_jsonb(old)));
  end if;
  return coalesce(new, old);
end $$;
create trigger audit_listings after insert or update or delete on public.listings
  for each row execute function public.audit_staff_change();
create trigger audit_verifications after insert or update or delete on public.verifications
  for each row execute function public.audit_staff_change();
create trigger audit_checks after insert or update or delete on public.verification_checks
  for each row execute function public.audit_staff_change();
create trigger audit_plans after insert or update or delete on public.plans
  for each row execute function public.audit_staff_change();
create trigger audit_settings after insert or update or delete on public.settings
  for each row execute function public.audit_staff_change();

-- ---------------------------------------------------------------- staff actions
-- Staff decide a verification. Approving re-runs the go-live check.
create or replace function public.decide_verification(
  _verification uuid, _outcome public.verification_outcome, _reason text, _reviewer_label text)
returns public.listing_status language plpgsql security definer set search_path = public as $$
declare v public.verifications; months int;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  select * into v from public.verifications where id = _verification for update;
  if not found then raise exception 'verification not found'; end if;
  if _outcome = 'approved' and exists (
    select 1 from public.verification_checks where verification_id = _verification
    and result in ('pending', 'failed')) then
    raise exception 'Every check must be passed, noted or not applicable before approval';
  end if;
  select coalesce((value #>> '{}')::int, 6) into months from public.settings where key = 'reverify_months';
  months := coalesce(months, 6);
  update public.verifications set outcome = _outcome, reason = _reason, reviewer_id = auth.uid(),
    reviewer_label = _reviewer_label, decided_at = now(),
    reverify_due = case when _outcome = 'approved' then (current_date + make_interval(months => months))::date end
  where id = _verification;
  insert into public.verification_events (listing_id, verification_id, actor_id, kind, details)
  values (v.listing_id, _verification, auth.uid(), 'decided', jsonb_build_object('outcome', _outcome, 'reason', _reason));

  perform set_config('therizo.status_by_system', 'on', true);
  if _outcome = 'approved' then
    update public.listings set verified_at = now(), status = 'approved' where id = v.listing_id and status <> 'live';
  elsif _outcome = 'rejected' then
    update public.listings set status = 'rejected' where id = v.listing_id;
  elsif _outcome = 'needs_info' then
    update public.listings set status = 'submitted' where id = v.listing_id;
  end if;
  perform set_config('therizo.status_by_system', 'off', true);
  return public.refresh_listing_status(v.listing_id);
end $$;

-- Staff start verifying a submitted listing: opens a cycle with the six checks.
create or replace function public.start_verification(_listing uuid, _waive_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare vid uuid; next_cycle int; fee uuid;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  select id into fee from public.entitlements
  where listing_id = _listing and kind = 'verification' and used_at is null order by created_at limit 1 for update;
  if fee is null and coalesce(btrim(_waive_note), '') = '' then
    raise exception 'The verification fee has not been paid. Give a reason to waive it.';
  end if;
  if fee is not null then update public.entitlements set used_at = now() where id = fee;
  else
    insert into public.entitlements (listing_id, kind, plan_code, source, granted_by, note, used_at)
    values (_listing, 'verification', 'waived', 'sponsored', auth.uid(), _waive_note, now());
  end if;
  select coalesce(max(cycle), 0) + 1 into next_cycle from public.verifications where listing_id = _listing;
  insert into public.verifications (listing_id, cycle) values (_listing, next_cycle) returning id into vid;
  insert into public.verification_checks (verification_id, check_key)
  select vid, k from unnest(array['title', 'registry', 'survey', 'identity', 'inspection', 'encumbrance']) k;
  perform set_config('therizo.status_by_system', 'on', true);
  update public.listings set status = 'in_verification' where id = _listing and status <> 'live';
  perform set_config('therizo.status_by_system', 'off', true);
  insert into public.verification_events (listing_id, verification_id, actor_id, kind)
  values (_listing, vid, auth.uid(), 'started');
  return vid;
end $$;

-- Staff grant a sponsored listing period (no payment), recorded with who and why.
create or replace function public.grant_sponsored(_listing uuid, _days int, _note text)
returns public.listing_status language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if _days is null or _days < 1 or _days > 365 then raise exception 'Days must be 1-365'; end if;
  insert into public.entitlements (listing_id, kind, plan_code, duration_days, source, granted_by, note)
  values (_listing, 'listing', 'sponsored', _days, 'sponsored', auth.uid(), _note);
  insert into public.verification_events (listing_id, actor_id, kind, details)
  values (_listing, auth.uid(), 'sponsored', jsonb_build_object('days', _days, 'note', _note));
  return public.refresh_listing_status(_listing);
end $$;

-- Daily job: expire what ran out, return what is due for a reminder.
create or replace function public.expire_listings()
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; r record;
begin
  for r in select id from public.listings where status = 'live'
           and (expires_at <= now() or not public.listing_verified_now(id) or public.listing_paid_until(id) is null)
  loop
    perform public.refresh_listing_status(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Records a provider-verified payment and grants what was bought, all in one transaction.
-- Called only by the payment webhook (service role) after it has re-verified the
-- transaction with the provider. Safe to call twice: a paid order is left as it is.
create or replace function public.fulfil_order(
  _reference text, _provider text, _status text, _amount_kobo bigint, _currency text,
  _channel text, _paid_at timestamptz, _raw jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare o public.orders; line record; inv text;
begin
  select * into o from public.orders where reference = _reference for update;
  if not found then raise exception 'Unknown order %', _reference; end if;

  insert into public.payments (order_id, provider, reference, status, amount_kobo, currency, channel, paid_at, raw)
  values (o.id, _provider, _reference, _status, _amount_kobo, _currency, _channel, _paid_at, _raw)
  on conflict (provider, reference) do update set status = excluded.status, raw = excluded.raw;

  if o.status = 'paid' then return 'already_paid'; end if;
  if _status <> 'success' then
    update public.orders set status = case when _status = 'abandoned' then 'abandoned' else 'failed' end where id = o.id;
    return 'not_paid';
  end if;
  if _amount_kobo <> o.amount_ngn * 100 or upper(_currency) <> o.currency then
    raise exception 'Amount or currency mismatch on % (paid % %, expected % NGN)', _reference, _amount_kobo, _currency, o.amount_ngn;
  end if;

  update public.orders set status = 'paid', paid_at = coalesce(_paid_at, now()) where id = o.id;
  for line in select * from public.order_lines where order_id = o.id loop
    insert into public.entitlements (listing_id, user_id, kind, plan_code, duration_days, source, order_id)
    values (o.listing_id, o.user_id, line.plan_kind, line.plan_code, line.duration_days, 'payment', o.id);
  end loop;
  inv := 'THZ-' || to_char(now(), 'YYYY') || '-' || nextval('public.invoice_seq');
  insert into public.invoices (number, order_id, user_id, total_ngn) values (inv, o.id, o.user_id, o.amount_ngn);
  if o.listing_id is not null then perform public.refresh_listing_status(o.listing_id); end if;
  return 'paid';
end $$;

revoke execute on function public.fulfil_order(text, text, text, bigint, text, text, timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.refresh_listing_status(uuid) from public, anon, authenticated;
revoke execute on function public.expire_listings() from public, anon, authenticated;
grant execute on function public.decide_verification(uuid, public.verification_outcome, text, text) to authenticated;
grant execute on function public.start_verification(uuid, text) to authenticated;
grant execute on function public.grant_sponsored(uuid, int, text) to authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-media', 'listing-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
       ('listing-documents', 'listing-documents', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Paths are "<listing id>/<file>". Owners write under their own listings; staff anywhere.
create or replace function public.owns_listing_path(_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.listings l
                 where l.id::text = split_part(_name, '/', 1) and l.lister_id = auth.uid())
$$;

create policy "listing media upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-media' and (public.owns_listing_path(name) or public.is_staff()));
create policy "listing media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-media' and (public.owns_listing_path(name) or public.is_staff()));
create policy "listing documents upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-documents' and (public.owns_listing_path(name) or public.is_staff()));
create policy "listing documents read" on storage.objects for select to authenticated
  using (bucket_id = 'listing-documents' and (public.owns_listing_path(name) or public.is_staff()));

-- ---------------------------------------------------------------- reference data
insert into public.cities (slug, name, state, status) values
  ('abuja', 'Abuja', 'FCT', 'live'),
  ('lagos', 'Lagos', 'Lagos', 'coming-soon'),
  ('port-harcourt', 'Port Harcourt', 'Rivers', 'coming-soon')
on conflict (slug) do nothing;

-- SAMPLE PRICES until the owner sets real ones in the Command Center.
insert into public.plans (code, kind, name, summary, price_ngn, duration_days, included_listings, sort) values
  ('verification', 'verification', 'Property verification', 'Required once before a listing goes live, and at each re-verification.', 75000, null, null, 1),
  ('list-30', 'listing', '30 days', 'Try the market.', 25000, 30, null, 2),
  ('list-60', 'listing', '60 days', 'Most homes sell or let in this window.', 45000, 60, null, 3),
  ('list-90', 'listing', '90 days', 'For land and higher-value homes.', 60000, 90, null, 4),
  ('featured-14', 'boost', 'Featured boost', 'Top of search results and a home-page slot in your city.', 30000, 14, null, 5)
on conflict (code) do nothing;

insert into public.settings (key, value) values
  ('reverify_months', '6'),
  ('prices_are_sample', 'true')
on conflict (key) do nothing;
