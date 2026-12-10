-- Therizo platform, Phase 3: the distressed-property program (Therizo buys, renovates, resells).
--
-- The rules that matter are enforced here, not in the app:
--   * Sell-to-Therizo submissions are written only by the server (service role) after the
--     bot check, and only staff can read them. Nothing about a seller is public.
--   * Acquisition deals, notes, files, activity and offer calculations are staff-only.
--   * Activity and saved offer calculations are append-only.
--   * Moving a deal to "listed" creates a Therizo Owned listing in "submitted" state. It still
--     goes through the full six-check verification: no listing is created live.
--   * Moving a deal to "sold" marks its listing sold, which takes it off the public site.
-- The old CRM table "deals" is left untouched; the new pipeline is "acquisitions".

-- ---------------------------------------------------------------- types
create type public.acquisition_stage as enum (
  'new', 'reviewing', 'title_check', 'inspection_booked', 'offer_made',
  'under_contract', 'acquired', 'renovating', 'listed', 'sold', 'dropped'
);
create type public.sell_submission_status as enum ('new', 'reviewing', 'converted', 'declined', 'spam');

-- ---------------------------------------------------------------- sell-to-therizo submissions
create table public.sell_submissions (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'S-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  name text not null,
  email text not null,
  phone text not null,
  city text not null,
  address text not null,                    -- private: staff only
  property_type text not null,
  condition text not null,
  reason text not null,
  asking_price_ngn bigint check (asking_price_ngn > 0),
  timeline text not null,
  documents text[] not null default '{}',
  notes text,
  consent_text text not null,               -- the exact wording the seller agreed to
  consent_at timestamptz not null,
  ip_hash text,                             -- salted hash, for rate limits only
  status public.sell_submission_status not null default 'new',
  staff_note text,
  acquisition_id uuid,                      -- set when a deal is opened from it
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sell_submissions_status_idx on public.sell_submissions (status, created_at desc);
create index sell_submissions_ip_idx on public.sell_submissions (ip_hash, created_at desc);
create trigger sell_submissions_touch before update on public.sell_submissions
  for each row execute function public.touch_updated_at();

create table public.sell_submission_photos (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.sell_submissions(id) on delete cascade,
  path text not null,                       -- PRIVATE bucket sell-photos; supplied by the seller
  created_at timestamptz not null default now()
);
create index sell_submission_photos_idx on public.sell_submission_photos (submission_id);

-- ---------------------------------------------------------------- acquisitions (the pipeline)
create table public.acquisitions (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'D-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  title text not null check (char_length(title) between 3 and 140),
  stage public.acquisition_stage not null default 'new',
  stage_changed_at timestamptz not null default now(),
  source text not null default 'staff' check (source in ('sell_form', 'sonar', 'staff')),
  submission_id uuid references public.sell_submissions(id) on delete set null,
  -- where and what
  city_slug text references public.cities(slug),
  area_id uuid references public.areas(id),
  address_line text,
  kind public.listing_kind,
  title_type text,
  bedrooms smallint check (bedrooms between 0 and 30),
  bathrooms smallint check (bathrooms between 0 and 30),
  size_sqm int check (size_sqm > 0),
  plot_sqm int check (plot_sqm > 0),
  -- the seller
  owner_name text,
  owner_email text,
  owner_phone text,
  -- money (naira)
  asking_price_ngn bigint check (asking_price_ngn > 0),
  est_resale_ngn bigint check (est_resale_ngn > 0),
  repair_budget_ngn bigint check (repair_budget_ngn >= 0),
  offer_ngn bigint check (offer_ngn > 0),
  purchase_price_ngn bigint check (purchase_price_ngn > 0),
  list_price_ngn bigint check (list_price_ngn > 0),
  sale_price_ngn bigint check (sale_price_ngn > 0),
  -- what the public listing will say once listed
  listing_title text check (listing_title is null or char_length(listing_title) between 10 and 120),
  listing_description text,
  listing_id uuid references public.listings(id) on delete set null,
  dropped_reason text,
  assigned_to uuid references auth.users(id),
  created_by uuid references auth.users(id),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index acquisitions_stage_idx on public.acquisitions (stage, stage_changed_at);
create trigger acquisitions_touch before update on public.acquisitions
  for each row execute function public.touch_updated_at();
alter table public.sell_submissions
  add constraint sell_submissions_acquisition_fk foreign key (acquisition_id) references public.acquisitions(id) on delete set null;

create table public.acquisition_notes (
  id uuid primary key default gen_random_uuid(),
  acquisition_id uuid not null references public.acquisitions(id) on delete cascade,
  author_id uuid references auth.users(id),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index acquisition_notes_idx on public.acquisition_notes (acquisition_id, created_at desc);

create table public.acquisition_files (
  id uuid primary key default gen_random_uuid(),
  acquisition_id uuid not null references public.acquisitions(id) on delete cascade,
  kind text not null check (kind in ('title', 'survey', 'contract', 'receipt', 'inspection', 'photo', 'other')),
  path text not null,                       -- PRIVATE bucket acquisition-files: "<acquisition id>/<file>"
  file_name text not null,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index acquisition_files_idx on public.acquisition_files (acquisition_id);

create table public.acquisition_activity (
  id bigint generated always as identity primary key,
  acquisition_id uuid not null references public.acquisitions(id) on delete cascade,
  actor_id uuid references auth.users(id),
  kind text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index acquisition_activity_idx on public.acquisition_activity (acquisition_id, created_at desc);
-- Append-only, with one exception: purge_sample_data() may delete rows that belong to sample records.
create or replace function public.forbid_change_except_sample_purge()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and coalesce(current_setting('therizo.purging_samples', true), 'off') = 'on' then return old; end if;
  raise exception '% is append-only', tg_table_name;
end $$;
create trigger acquisition_activity_append_only before update or delete on public.acquisition_activity
  for each row execute function public.forbid_change_except_sample_purge();

-- Saved offer calculations: inputs, results and the assumptions used, recomputed on the server.
create table public.offer_calcs (
  id uuid primary key default gen_random_uuid(),
  acquisition_id uuid not null references public.acquisitions(id) on delete cascade,
  inputs jsonb not null,
  results jsonb not null,
  max_offer_ngn bigint not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index offer_calcs_idx on public.offer_calcs (acquisition_id, created_at desc);
create trigger offer_calcs_append_only before update or delete on public.offer_calcs
  for each row execute function public.forbid_change_except_sample_purge();
-- Sample Therizo Owned listings carry verification history too.
drop trigger verification_events_append_only on public.verification_events;
create trigger verification_events_append_only before update or delete on public.verification_events
  for each row execute function public.forbid_change_except_sample_purge();

-- ---------------------------------------------------------------- stage rules
create or replace function public.slugify(_s text)
returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(coalesce(_s, '')), '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.guard_acquisition_stage()
returns trigger language plpgsql security definer set search_path = public as $$
declare lid uuid; days int; missing text[] := '{}';
begin
  if tg_op = 'INSERT' then
    if new.stage in ('listed', 'sold') then
      raise exception 'Create the deal first, then move it to %', new.stage;
    end if;
    return new;
  end if;
  if new.stage is not distinct from old.stage then return new; end if;
  new.stage_changed_at := now();

  if new.stage in ('acquired', 'renovating', 'listed', 'sold') and new.purchase_price_ngn is null then
    raise exception 'Record the purchase price before moving the deal to %', new.stage;
  end if;
  if new.stage = 'dropped' and coalesce(btrim(new.dropped_reason), '') = '' then
    raise exception 'Say why the deal was dropped';
  end if;
  if new.stage = 'sold' and new.sale_price_ngn is null then
    raise exception 'Record the sale price before marking the deal sold';
  end if;

  if new.stage = 'listed' then
    if new.listing_id is null then
      if new.listing_title is null then missing := array_append(missing, 'listing title'); end if;
      if new.kind is null then missing := array_append(missing, 'property type'); end if;
      if new.title_type is null then missing := array_append(missing, 'title type'); end if;
      if new.city_slug is null then missing := array_append(missing, 'city'); end if;
      if new.area_id is null then missing := array_append(missing, 'area'); end if;
      if new.list_price_ngn is null then missing := array_append(missing, 'list price'); end if;
      if cardinality(missing) > 0 then
        raise exception 'Before listing, add: %', array_to_string(missing, ', ');
      end if;
      -- A Therizo Owned listing starts "submitted": it must pass the six checks like any other.
      insert into public.listings (lister_id, source, title, slug, purpose, kind, price_ngn, bedrooms, bathrooms,
                                   size_sqm, plot_sqm, title_type, description, address_line, city_slug, area_id,
                                   status, is_sample)
      values (null, 'therizo_owned', new.listing_title, public.slugify(new.listing_title), 'buy', new.kind,
              new.list_price_ngn, new.bedrooms, new.bathrooms, new.size_sqm, new.plot_sqm, new.title_type,
              coalesce(new.listing_description, ''), new.address_line, new.city_slug, new.area_id,
              'submitted', new.is_sample)
      returning id into lid;
      new.listing_id := lid;
      -- Therizo pays itself no fees: the verification and the listing period are granted, on the record.
      select coalesce((value #>> '{}')::int, 365) into days from public.settings where key = 'therizo_owned_listing_days';
      insert into public.entitlements (listing_id, kind, plan_code, source, granted_by, note)
      values (lid, 'verification', 'therizo-owned', 'sponsored', auth.uid(), 'Therizo Owned: own property, no fee');
      insert into public.entitlements (listing_id, kind, plan_code, duration_days, source, granted_by, note)
      values (lid, 'listing', 'therizo-owned', least(greatest(coalesce(days, 365), 1), 365), 'sponsored', auth.uid(),
              'Therizo Owned: starts when verification is approved');
      insert into public.verification_events (listing_id, actor_id, kind, details)
      values (lid, auth.uid(), 'created_from_deal', jsonb_build_object('acquisition', new.ref));
    else
      -- Re-listing after a step back: the listing returns to the queue and is re-checked.
      perform set_config('therizo.status_by_system', 'on', true);
      update public.listings set status = 'submitted' where id = new.listing_id and status = 'withdrawn';
      perform set_config('therizo.status_by_system', 'off', true);
      perform public.refresh_listing_status(new.listing_id);
    end if;
  elsif new.stage = 'sold' then
    if new.listing_id is not null then
      perform set_config('therizo.status_by_system', 'on', true);
      update public.listings set status = 'sold' where id = new.listing_id;
      perform set_config('therizo.status_by_system', 'off', true);
    end if;
  elsif old.stage = 'listed' and new.listing_id is not null then
    -- Stepping back from "listed" takes the property off the market until it is listed again.
    perform set_config('therizo.status_by_system', 'on', true);
    update public.listings set status = 'withdrawn' where id = new.listing_id and status <> 'sold';
    perform set_config('therizo.status_by_system', 'off', true);
  end if;
  return new;
end $$;
create trigger acquisitions_guard_stage before insert or update on public.acquisitions
  for each row execute function public.guard_acquisition_stage();

-- Every new deal and stage change lands in the deal's own history.
create or replace function public.log_acquisition_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.acquisition_activity (acquisition_id, actor_id, kind, details)
    values (new.id, auth.uid(), 'created', jsonb_build_object('source', new.source, 'stage', new.stage));
  elsif new.stage is distinct from old.stage then
    insert into public.acquisition_activity (acquisition_id, actor_id, kind, details)
    values (new.id, auth.uid(), 'stage', jsonb_build_object('from', old.stage, 'to', new.stage,
            'listing_id', new.listing_id, 'reason', case when new.stage = 'dropped' then new.dropped_reason end));
  end if;
  return new;
end $$;
create trigger acquisitions_log after insert or update on public.acquisitions
  for each row execute function public.log_acquisition_activity();

-- Staff open a deal from a submission; the submission is marked converted.
create or replace function public.convert_submission(_submission uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare s public.sell_submissions; aid uuid;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  select * into s from public.sell_submissions where id = _submission for update;
  if not found then raise exception 'submission not found'; end if;
  if s.acquisition_id is not null then return s.acquisition_id; end if;
  insert into public.acquisitions (title, source, submission_id, city_slug, address_line, owner_name, owner_email,
                                   owner_phone, asking_price_ngn, created_by, is_sample)
  values (left(s.property_type || ', ' || s.address, 140), 'sell_form', s.id,
          (select slug from public.cities where slug = s.city), s.address, s.name, s.email, s.phone,
          s.asking_price_ngn, auth.uid(), s.is_sample)
  returning id into aid;
  update public.sell_submissions set status = 'converted', acquisition_id = aid where id = s.id;
  return aid;
end $$;

-- Pipeline value by stage. "Value" is the best figure known so far for each deal:
-- sale price, then list price, estimated resale, offer, asking price.
create or replace view public.acquisition_pipeline
with (security_invoker = true) as
select stage, count(*)::int as deals,
       coalesce(sum(coalesce(sale_price_ngn, list_price_ngn, est_resale_ngn, offer_ngn, asking_price_ngn)), 0)::bigint as value_ngn
from public.acquisitions
group by stage;
grant select on public.acquisition_pipeline to authenticated;

-- Retention (NDPA 2023): declined and spam submissions are deleted after 24 months.
-- Returns the photo paths so the job can remove the files from storage first.
create or replace function public.expired_sell_submissions()
returns table (id uuid, photo_paths text[]) language sql stable security definer set search_path = public as $$
  select s.id, coalesce(array_agg(p.path) filter (where p.path is not null), '{}')
  from public.sell_submissions s left join public.sell_submission_photos p on p.submission_id = s.id
  where s.status in ('declined', 'spam') and s.acquisition_id is null and s.created_at < now() - interval '24 months'
  group by s.id
$$;
revoke execute on function public.expired_sell_submissions() from public, anon, authenticated;

-- Removes every SAMPLE deal, submission and sample Therizo Owned listing, with their history.
-- Real records are never touched: only rows with is_sample = true are deleted.
create or replace function public.purge_sample_data()
returns jsonb language plpgsql security definer set search_path = public as $$
declare d int; s int; l int;
begin
  if not (public.is_staff() or auth.role() = 'service_role') then raise exception 'Staff only'; end if;
  perform set_config('therizo.purging_samples', 'on', true);
  delete from public.acquisitions where is_sample;  get diagnostics d = row_count;
  delete from public.sell_submissions where is_sample;  get diagnostics s = row_count;
  delete from public.listings where is_sample and source = 'therizo_owned';  get diagnostics l = row_count;
  perform set_config('therizo.purging_samples', 'off', true);
  return jsonb_build_object('deals', d, 'submissions', s, 'listings', l);
end $$;
grant execute on function public.purge_sample_data() to authenticated;

-- ---------------------------------------------------------------- RLS: staff only
alter table public.sell_submissions enable row level security;
alter table public.sell_submission_photos enable row level security;
alter table public.acquisitions enable row level security;
alter table public.acquisition_notes enable row level security;
alter table public.acquisition_files enable row level security;
alter table public.acquisition_activity enable row level security;
alter table public.offer_calcs enable row level security;

-- Submissions arrive through the server (service role), so there is no insert policy.
create policy "staff read submissions" on public.sell_submissions for select to authenticated using (public.is_staff());
create policy "staff update submissions" on public.sell_submissions for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff read submission photos" on public.sell_submission_photos for select to authenticated using (public.is_staff());

create policy "staff read deals" on public.acquisitions for select to authenticated using (public.is_staff());
create policy "staff create deals" on public.acquisitions for insert to authenticated with check (public.is_staff());
create policy "staff edit deals" on public.acquisitions for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "staff read notes" on public.acquisition_notes for select to authenticated using (public.is_staff());
create policy "staff add own notes" on public.acquisition_notes for insert to authenticated
  with check (public.is_staff() and author_id = auth.uid());

create policy "staff read deal files" on public.acquisition_files for select to authenticated using (public.is_staff());
create policy "staff add deal files" on public.acquisition_files for insert to authenticated
  with check (public.is_staff() and uploaded_by = auth.uid());
create policy "staff remove deal files" on public.acquisition_files for delete to authenticated using (public.is_staff());

create policy "staff read deal activity" on public.acquisition_activity for select to authenticated using (public.is_staff());
create policy "staff add deal activity" on public.acquisition_activity for insert to authenticated
  with check (public.is_staff() and actor_id = auth.uid());

create policy "staff read offer calcs" on public.offer_calcs for select to authenticated using (public.is_staff());
create policy "staff save offer calcs" on public.offer_calcs for insert to authenticated
  with check (public.is_staff() and created_by = auth.uid());

-- Every staff change is in the audit log as well.
create trigger audit_sell_submissions after update or delete on public.sell_submissions
  for each row execute function public.audit_staff_change();
create trigger audit_acquisitions after insert or update or delete on public.acquisitions
  for each row execute function public.audit_staff_change();
create trigger audit_acquisition_files after insert or delete on public.acquisition_files
  for each row execute function public.audit_staff_change();
create trigger audit_offer_calcs after insert on public.offer_calcs
  for each row execute function public.audit_staff_change();

grant execute on function public.convert_submission(uuid) to authenticated;

-- ---------------------------------------------------------------- storage (both private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sell-photos', 'sell-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
       ('acquisition-files', 'acquisition-files', false, 20971520,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "staff read seller photos" on storage.objects for select to authenticated
  using (bucket_id = 'sell-photos' and public.is_staff());
create policy "staff remove seller photos" on storage.objects for delete to authenticated
  using (bucket_id = 'sell-photos' and public.is_staff());
create policy "staff read deal files" on storage.objects for select to authenticated
  using (bucket_id = 'acquisition-files' and public.is_staff());
create policy "staff upload deal files" on storage.objects for insert to authenticated
  with check (bucket_id = 'acquisition-files' and public.is_staff());
create policy "staff remove deal files" on storage.objects for delete to authenticated
  using (bucket_id = 'acquisition-files' and public.is_staff());

-- ---------------------------------------------------------------- settings
-- SAMPLE ASSUMPTIONS for the offer calculator until the owner sets real ones in the Command Center.
insert into public.settings (key, value) values
  ('therizo_owned_listing_days', '365'),
  ('offer_assumptions', '{
     "contingencyPct": 15,
     "legalPct": 5,
     "titlePct": 3,
     "dueDiligenceNgn": 500000,
     "holdingMonths": 6,
     "holdingMonthlyNgn": 250000,
     "financeRatePct": 0,
     "agentFeePct": 5,
     "targetMarginPct": 20,
     "isSample": true
   }'::jsonb)
on conflict (key) do nothing;
