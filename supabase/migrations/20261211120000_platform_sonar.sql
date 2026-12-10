-- Therizo platform, Phase 4a: sonar, outreach, consent, suppression and the AI writer log.
--
-- How the sonar works (owner, 2026-12-09): Claude researches leads in chat from public sources
-- and loads them here with the source URL and the time found. Scoring is rules in code. The
-- in-app AI (GPT-6 Luna) only WRITES: outreach drafts, lead summaries, reply classification.
-- Outreach is sent automatically (like Vandyvah), within limits enforced HERE:
--   * nothing is queued or sent to a contact on the suppression list (permanent);
--   * every message names Therizo and carries an opt-out (STOP / unsubscribe);
--   * "sent" is set only by the sending job (service role) or staff, never while outreach is
--     paused, never over the channel's daily cap; the job also obeys the per-channel auto-send
--     switch and quiet hours (Lagos time);
--   * a lead's contact details are stored only with the URL where they were published.
-- Consent before publish: a listing created from a sonar lead starts as the owner's own draft
-- and cannot leave draft without a completed consent request. It is then verified and paid
-- (or sponsored) like any other listing. Photos come from the owner or Therizo staff only.

-- ---------------------------------------------------------------- types
create type public.lead_stage as enum (
  'new', 'reviewing', 'contacted', 'replied', 'consent_sent', 'consented', 'moved_to_deals', 'rejected', 'opted_out'
);
create type public.distributor_status as enum ('NO_DISTRIBUTOR', 'WEAK', 'HAS_DISTRIBUTOR', 'UNKNOWN');
create type public.outreach_channel as enum ('email', 'sms', 'whatsapp');
create type public.outreach_status as enum ('draft', 'queued', 'sent', 'failed', 'cancelled', 'blocked');

-- ---------------------------------------------------------------- helpers
-- One key per contact, the same in SQL and in src/lib/outreach.ts (contactKey):
-- emails lower-cased; phones as digits with Nigerian numbers in 234… form; then SHA-256.
create or replace function public.contact_hash(_v text)
returns text language plpgsql immutable as $$
declare v text := btrim(coalesce(_v, '')); d text;
begin
  if v = '' then return null; end if;
  if position('@' in v) > 0 then
    v := lower(v);
  else
    d := regexp_replace(v, '\D', '', 'g');
    if d like '0%' and length(d) = 11 then d := '234' || substr(d, 2); end if;
    v := d;
  end if;
  return encode(sha256(convert_to(v, 'UTF8')), 'hex');
end $$;

create or replace function public.setting(_key text)
returns jsonb language sql stable security definer set search_path = public as $$
  select value from public.settings where key = _key
$$;

-- ---------------------------------------------------------------- sources, runs, items
create table public.sonar_sources (
  key text primary key,
  name text not null,
  kind text not null check (kind in ('local', 'international')),
  method text not null check (method in ('research', 'manual', 'rss', 'public_page', 'api')),
  enabled boolean not null default false,
  schedule text check (schedule in ('daily', 'weekly')),
  config jsonb not null default '{}',
  terms_reviewed_at date,
  terms_note text,
  created_at timestamptz not null default now()
);

create table public.sonar_runs (
  id uuid primary key default gen_random_uuid(),
  source_key text not null references public.sonar_sources(key),
  mode text not null check (mode in ('research_in_chat', 'scheduled', 'run_now', 'manual')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_found int not null default 0,
  leads_created int not null default 0,
  duplicates int not null default 0,
  errors jsonb not null default '[]',
  cost_usd numeric(10, 4) not null default 0,
  note text,
  created_by uuid references auth.users(id)
);
create index sonar_runs_idx on public.sonar_runs (started_at desc);

create table public.sonar_items (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.sonar_runs(id) on delete set null,
  source_key text not null references public.sonar_sources(key),
  source_url text not null check (source_url ~* '^https?://'),
  fetched_at timestamptz not null,
  title text,
  raw jsonb not null default '{}',
  content_hash text not null unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- property leads
create table public.property_leads (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'L-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  item_id uuid references public.sonar_items(id) on delete set null,
  source_key text not null references public.sonar_sources(key),
  source_url text not null check (source_url ~* '^https?://'),
  found_at timestamptz not null,
  title text not null,
  description text,
  city_slug text references public.cities(slug),
  area_id uuid references public.areas(id),
  address_text text,
  kind public.listing_kind,
  purpose public.listing_purpose not null default 'buy',
  bedrooms smallint,
  title_type text,
  price_ngn bigint check (price_ngn > 0),
  est_market_ngn bigint check (est_market_ngn > 0),
  signals text[] not null default '{}',      -- e.g. distress-sale, relocation, auction, needs-renovation
  -- Contact details ONLY as the owner or agent published them for selling this property.
  contact_name text,
  contact_email text,
  contact_phone text,
  contact_source_url text check (contact_source_url is null or contact_source_url ~* '^https?://'),
  constraint contact_needs_its_source check (
    (contact_email is null and contact_phone is null) or contact_source_url is not null),
  score smallint not null default 0 check (score between 0 and 100),
  subscores jsonb not null default '[]',     -- [{key, label, points, max, reason}]
  summary text,                              -- written by the AI writer from the evidence
  stage public.lead_stage not null default 'new',
  stage_changed_at timestamptz not null default now(),
  dedupe_key text,
  duplicate_of uuid references public.property_leads(id) on delete set null,
  acquisition_id uuid references public.acquisitions(id) on delete set null,
  listing_id uuid references public.listings(id) on delete set null,
  rejected_reason text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index property_leads_stage_idx on public.property_leads (stage, score desc);
create index property_leads_dedupe_idx on public.property_leads (dedupe_key);
create trigger property_leads_touch before update on public.property_leads
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- supplier opportunities
create table public.supplier_leads (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'P-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  source_key text not null references public.sonar_sources(key),
  found_at timestamptz not null,
  maker text not null,
  country text,
  website text check (website is null or website ~* '^https?://'),
  category text not null,
  products text,
  distributor_status public.distributor_status not null default 'UNKNOWN',
  evidence_urls text[] not null default '{}',
  certification_note text,                   -- e.g. SONCAP needs
  fob_price_usd numeric(12, 2),
  freight_usd numeric(12, 2),
  contact_name text,
  contact_email text,
  contact_source_url text check (contact_source_url is null or contact_source_url ~* '^https?://'),
  constraint supplier_contact_needs_its_source check (contact_email is null or contact_source_url is not null),
  score smallint not null default 0 check (score between 0 and 100),
  subscores jsonb not null default '[]',
  summary text,
  stage public.lead_stage not null default 'new',
  stage_changed_at timestamptz not null default now(),
  dedupe_key text unique,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger supplier_leads_touch before update on public.supplier_leads
  for each row execute function public.touch_updated_at();

-- Editable import duty table for landed-cost estimates (SAMPLE rates until checked).
create table public.duty_rates (
  category text primary key,
  duty_pct numeric(5, 2) not null,
  vat_pct numeric(5, 2) not null default 7.5,
  levies_pct numeric(5, 2) not null default 0,
  clearing_pct numeric(5, 2) not null default 0,
  note text,
  is_sample boolean not null default true,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_stage_changed()
returns trigger language plpgsql as $$
begin
  if new.stage is distinct from old.stage then new.stage_changed_at := now(); end if;
  return new;
end $$;
create trigger property_leads_stage before update on public.property_leads
  for each row execute function public.touch_stage_changed();
create trigger supplier_leads_stage before update on public.supplier_leads
  for each row execute function public.touch_stage_changed();

-- ---------------------------------------------------------------- suppression (permanent)
create table public.suppression_list (
  contact_hash text primary key,
  kind text not null check (kind in ('email', 'phone')),
  reason text,
  source text not null check (source in ('unsubscribe_page', 'reply_stop', 'staff', 'data_request')),
  created_at timestamptz not null default now()
);
create trigger suppression_permanent before update or delete on public.suppression_list
  for each row execute function public.forbid_change();

create or replace function public.is_suppressed(_contact text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.suppression_list where contact_hash = public.contact_hash(_contact))
$$;

-- ---------------------------------------------------------------- outreach
create table public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  property_lead_id uuid references public.property_leads(id) on delete cascade,
  supplier_lead_id uuid references public.supplier_leads(id) on delete cascade,
  constraint one_lead check ((property_lead_id is null) <> (supplier_lead_id is null)),
  channel public.outreach_channel not null,
  recipient text not null,
  recipient_hash text not null,
  subject text,
  body text not null check (char_length(body) between 20 and 5000),
  status public.outreach_status not null default 'draft',
  drafted_by text not null default 'staff' check (drafted_by in ('ai', 'staff', 'template')),
  llm_call_id uuid,
  approved_by uuid references auth.users(id),
  queued_at timestamptz,
  sent_at timestamptz,
  provider_id text,
  error text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outreach_status_idx on public.outreach_messages (status, channel, queued_at);
create index outreach_recipient_idx on public.outreach_messages (recipient_hash);
create trigger outreach_touch before update on public.outreach_messages
  for each row execute function public.touch_updated_at();

create or replace function public.outreach_sent_today(_channel public.outreach_channel)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.outreach_messages
  where channel = _channel and status = 'sent'
    and (sent_at at time zone 'Africa/Lagos')::date = (now() at time zone 'Africa/Lagos')::date
$$;

-- Why a message may not be sent right now, or null if it may. Used by the trigger and the job.
create or replace function public.outreach_block_reason(_channel public.outreach_channel, _by_job boolean)
returns text language plpgsql stable security definer set search_path = public as $$
declare cap int; qs int; qe int; h int; auto jsonb;
begin
  if coalesce((public.setting('outreach_paused') #>> '{}')::boolean, false) then return 'Outreach is paused in Settings'; end if;
  cap := coalesce((public.setting('outreach_daily_cap') ->> _channel::text)::int, 0);
  if public.outreach_sent_today(_channel) >= cap then return format('Daily %s cap of %s reached', _channel, cap); end if;
  if _by_job then
    auto := public.setting('outreach_auto_send');
    if not coalesce((auto ->> _channel::text)::boolean, false) then return format('Automatic %s sending is switched off', _channel); end if;
    qs := coalesce((public.setting('outreach_quiet_hours') ->> 'start')::int, 20);
    qe := coalesce((public.setting('outreach_quiet_hours') ->> 'end')::int, 8);
    h := extract(hour from now() at time zone 'Africa/Lagos')::int;
    if (qs > qe and (h >= qs or h < qe)) or (qs < qe and h >= qs and h < qe) then
      return 'Quiet hours (Lagos time)';
    end if;
  end if;
  return null;
end $$;

create or replace function public.guard_outreach()
returns trigger language plpgsql security definer set search_path = public as $$
declare why text;
begin
  new.recipient_hash := public.contact_hash(new.recipient);
  if new.status in ('queued', 'sent') and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    if exists (select 1 from public.suppression_list where contact_hash = new.recipient_hash) then
      raise exception 'This contact has opted out. Therizo never contacts them again.';
    end if;
    if new.body !~* 'therizo' then raise exception 'Every message must say it is from Therizo'; end if;
    if new.channel = 'email' and new.body !~* 'unsubscribe' then
      raise exception 'Every email must include the unsubscribe line';
    end if;
    if new.channel in ('sms', 'whatsapp') and new.body !~ 'STOP' then
      raise exception 'Every SMS or WhatsApp message must include "Reply STOP"';
    end if;
    if new.status = 'queued' then new.queued_at := coalesce(new.queued_at, now()); end if;
  end if;
  if new.status = 'sent' and (tg_op = 'INSERT' or old.status is distinct from 'sent') then
    if not (auth.role() = 'service_role' or public.is_staff()) then raise exception 'Only the sending job or staff can send'; end if;
    why := public.outreach_block_reason(new.channel, auth.role() = 'service_role');
    if why is not null then raise exception 'Not sent: %', why; end if;
    new.sent_at := coalesce(new.sent_at, now());
  end if;
  return new;
end $$;
create trigger outreach_guard before insert or update on public.outreach_messages
  for each row execute function public.guard_outreach();

-- Opting out cancels anything waiting and marks the leads; the entry itself is permanent.
create or replace function public.apply_suppression()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.outreach_messages set status = 'cancelled', error = 'Contact opted out'
  where recipient_hash = new.contact_hash and status in ('draft', 'queued');
  update public.property_leads set stage = 'opted_out'
  where (public.contact_hash(contact_email) = new.contact_hash or public.contact_hash(contact_phone) = new.contact_hash)
    and stage not in ('consented', 'moved_to_deals');
  update public.supplier_leads set stage = 'opted_out' where public.contact_hash(contact_email) = new.contact_hash;
  return new;
end $$;
create trigger suppression_apply after insert on public.suppression_list
  for each row execute function public.apply_suppression();

create table public.outreach_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.outreach_messages(id) on delete set null,
  property_lead_id uuid references public.property_leads(id) on delete cascade,
  supplier_lead_id uuid references public.supplier_leads(id) on delete cascade,
  channel public.outreach_channel not null,
  from_contact text not null,
  body text not null,
  received_at timestamptz not null default now(),
  classification text check (classification in ('interested', 'not_interested', 'opt_out', 'question', 'other')),
  logged_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- A reply that opts out goes straight onto the suppression list; any reply moves the lead on.
create or replace function public.apply_reply()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.classification = 'opt_out' or btrim(upper(new.body)) in ('STOP', 'UNSUBSCRIBE', 'STOP ALL') then
    insert into public.suppression_list (contact_hash, kind, reason, source)
    values (public.contact_hash(new.from_contact), case when position('@' in new.from_contact) > 0 then 'email' else 'phone' end,
            'Replied: ' || left(new.body, 60), 'reply_stop')
    on conflict (contact_hash) do nothing;
  else
    update public.property_leads set stage = 'replied' where id = new.property_lead_id and stage in ('new', 'reviewing', 'contacted');
    update public.supplier_leads set stage = 'replied' where id = new.supplier_lead_id and stage in ('new', 'reviewing', 'contacted');
  end if;
  return new;
end $$;
create trigger replies_apply after insert on public.outreach_replies
  for each row execute function public.apply_reply();

-- ---------------------------------------------------------------- consent before publish
create table public.consent_requests (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,           -- SHA-256 of the link token; the token itself is never stored
  property_lead_id uuid not null references public.property_leads(id) on delete cascade,
  recipient text,
  expires_at timestamptz not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  completed_at timestamptz,
  completed_by uuid references auth.users(id),
  signer_name text,
  signer_role text check (signer_role in ('owner', 'agent')),
  consent_text text,
  listing_id uuid references public.listings(id) on delete set null,
  revoked_at timestamptz
);

-- What the consent page may show: the property facts, never other leads or staff notes.
create or replace function public.consent_lookup(_token text)
returns table (lead_ref text, title text, description text, city_slug text, area_id uuid, area_name text, kind public.listing_kind,
               purpose public.listing_purpose, bedrooms smallint, title_type text, price_ngn bigint, status text)
language plpgsql security definer set search_path = public as $$
declare c public.consent_requests; l public.property_leads;
begin
  select * into c from public.consent_requests where token_hash = encode(sha256(convert_to(coalesce(_token, ''), 'UTF8')), 'hex');
  if not found then return; end if;
  select * into l from public.property_leads where id = c.property_lead_id;
  if c.opened_at is null then update public.consent_requests set opened_at = now() where id = c.id; end if;
  return query select l.ref, l.title, l.description, l.city_slug, l.area_id, (select a.name from public.areas a where a.id = l.area_id),
    l.kind, l.purpose, l.bedrooms, l.title_type, l.price_ngn,
    case when c.revoked_at is not null then 'revoked' when c.completed_at is not null then 'completed'
         when c.expires_at < now() then 'expired' else 'open' end;
end $$;

-- The owner (signed in to their own lister account) records consent; this creates THEIR draft listing.
create or replace function public.complete_consent(
  _token text, _signer_name text, _signer_role text, _consent_text text,
  _title text, _kind public.listing_kind, _purpose public.listing_purpose, _price_ngn bigint, _title_type text,
  _area_id uuid, _bedrooms smallint default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare c public.consent_requests; lid uuid; city text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into c from public.consent_requests
  where token_hash = encode(sha256(convert_to(coalesce(_token, ''), 'UTF8')), 'hex') for update;
  if not found or c.revoked_at is not null then raise exception 'This consent link is not valid'; end if;
  if c.completed_at is not null then raise exception 'Consent was already given with this link'; end if;
  if c.expires_at < now() then raise exception 'This consent link has expired. Ask Therizo for a new one.'; end if;
  if coalesce(btrim(_signer_name), '') = '' or _signer_role not in ('owner', 'agent') or coalesce(btrim(_consent_text), '') = '' then
    raise exception 'Name, role and consent are required';
  end if;
  select city_slug into city from public.areas where id = _area_id;
  if city is null then raise exception 'Choose the area'; end if;
  perform set_config('therizo.consent_insert', 'on', true);
  insert into public.listings (lister_id, source, title, slug, purpose, kind, price_ngn, title_type, city_slug, area_id, bedrooms, status)
  values (auth.uid(), 'sonar_consented', _title, public.slugify(_title), _purpose, _kind, _price_ngn, _title_type, city, _area_id, _bedrooms, 'draft')
  returning id into lid;
  perform set_config('therizo.consent_insert', 'off', true);
  update public.consent_requests set completed_at = now(), completed_by = auth.uid(), signer_name = btrim(_signer_name),
    signer_role = _signer_role, consent_text = _consent_text, listing_id = lid where id = c.id;
  update public.property_leads set stage = 'consented', listing_id = lid where id = c.property_lead_id;
  return lid;
end $$;

-- The listing status guard from Phase 2, extended for consent: a sonar listing can only be
-- created through complete_consent(), as a draft, and cannot leave draft without consent.
create or replace function public.guard_listing_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare by_system boolean := coalesce(current_setting('therizo.status_by_system', true), 'off') = 'on';
        by_consent boolean := coalesce(current_setting('therizo.consent_insert', true), 'off') = 'on';
begin
  if tg_op = 'INSERT' then
    if new.status = 'live' and not by_system then
      raise exception 'A listing cannot be created live';
    end if;
    if new.source = 'sonar_consented' and new.status <> 'draft' then
      raise exception 'A listing from a sonar lead starts as the owner''s draft';
    end if;
    if auth.role() = 'authenticated' and not public.is_staff() then
      if new.status not in ('draft', 'submitted') then raise exception 'New listings start as draft'; end if;
      if new.lister_id is distinct from auth.uid() then raise exception 'Not your listing'; end if;
      if new.is_sample or not (new.source = 'lister' or (new.source = 'sonar_consented' and by_consent)) then
        raise exception 'Not allowed';
      end if;
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'live' and not by_system then
      raise exception 'Only the go-live check can make a listing live';
    end if;
    if new.source = 'sonar_consented' and old.status = 'draft' and new.status not in ('draft', 'withdrawn')
       and not exists (select 1 from public.consent_requests where listing_id = new.id and completed_at is not null) then
      raise exception 'This property came from the sonar: it needs the owner''s recorded consent first';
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

  if auth.role() = 'authenticated' and not public.is_staff() and not by_system then
    if new.verified_at is distinct from old.verified_at or new.expires_at is distinct from old.expires_at
       or new.featured_until is distinct from old.featured_until or new.live_since is distinct from old.live_since
       or new.lister_id is distinct from old.lister_id or new.source is distinct from old.source
       or new.is_sample is distinct from old.is_sample then
      raise exception 'System fields are set by Therizo only';
    end if;
    if old.status in ('in_verification', 'approved', 'live', 'expired')
       and (new.price_ngn, new.title_type, new.area_id, new.kind, new.purpose, new.plot_sqm, new.size_sqm)
           is distinct from (old.price_ngn, old.title_type, old.area_id, old.kind, old.purpose, old.plot_sqm, old.size_sqm) then
      raise exception 'Verified details can only be changed by Therizo staff. Contact us to update them.';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------- AI writer log
create table public.llm_calls (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('outreach_draft', 'lead_summary', 'reply_classification')),
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  ok boolean not null,
  error text,
  related_id uuid,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index llm_calls_day_idx on public.llm_calls (created_at desc);

create or replace function public.llm_spend_today()
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(cost_usd), 0) from public.llm_calls
  where (created_at at time zone 'Africa/Lagos')::date = (now() at time zone 'Africa/Lagos')::date
$$;

-- ---------------------------------------------------------------- RLS: staff only (consent via functions)
alter table public.sonar_sources enable row level security;
alter table public.sonar_runs enable row level security;
alter table public.sonar_items enable row level security;
alter table public.property_leads enable row level security;
alter table public.supplier_leads enable row level security;
alter table public.duty_rates enable row level security;
alter table public.suppression_list enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.outreach_replies enable row level security;
alter table public.consent_requests enable row level security;
alter table public.llm_calls enable row level security;

create policy "staff manage sources" on public.sonar_sources for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read runs" on public.sonar_runs for select to authenticated using (public.is_staff());
create policy "staff log runs" on public.sonar_runs for insert to authenticated with check (public.is_staff());
create policy "staff read items" on public.sonar_items for select to authenticated using (public.is_staff());
create policy "staff manage property leads" on public.property_leads for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage supplier leads" on public.supplier_leads for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage duty rates" on public.duty_rates for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read suppression" on public.suppression_list for select to authenticated using (public.is_staff());
create policy "staff add suppression" on public.suppression_list for insert to authenticated with check (public.is_staff());
create policy "staff manage outreach" on public.outreach_messages for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage replies" on public.outreach_replies for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage consent requests" on public.consent_requests for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read ai log" on public.llm_calls for select to authenticated using (public.is_staff());

create trigger audit_sonar_sources after insert or update or delete on public.sonar_sources for each row execute function public.audit_staff_change();
create trigger audit_property_leads after insert or update or delete on public.property_leads for each row execute function public.audit_staff_change();
create trigger audit_supplier_leads after insert or update or delete on public.supplier_leads for each row execute function public.audit_staff_change();
create trigger audit_outreach after insert or update or delete on public.outreach_messages for each row execute function public.audit_staff_change();
create trigger audit_suppression after insert on public.suppression_list for each row execute function public.audit_staff_change();
create trigger audit_consent after insert or update on public.consent_requests for each row execute function public.audit_staff_change();
create trigger audit_duty_rates after insert or update or delete on public.duty_rates for each row execute function public.audit_staff_change();

grant execute on function public.consent_lookup(text) to anon, authenticated;
grant execute on function public.complete_consent(text, text, text, text, text, public.listing_kind, public.listing_purpose, bigint, text, uuid, smallint) to authenticated;
-- Postgres lets anyone run a function unless told otherwise: these are internal.
revoke execute on function public.setting(text) from public, anon, authenticated;
revoke execute on function public.is_suppressed(text) from public, anon, authenticated;
revoke execute on function public.outreach_sent_today(public.outreach_channel) from public, anon, authenticated;
revoke execute on function public.llm_spend_today() from public, anon, authenticated;
revoke execute on function public.outreach_block_reason(public.outreach_channel, boolean) from public, anon, authenticated;
revoke execute on function public.complete_consent(text, text, text, text, text, public.listing_kind, public.listing_purpose, bigint, text, uuid, smallint) from public, anon;
grant execute on function public.setting(text), public.is_suppressed(text), public.outreach_sent_today(public.outreach_channel),
  public.llm_spend_today(), public.outreach_block_reason(public.outreach_channel, boolean) to service_role;

-- ---------------------------------------------------------------- reference data
insert into public.sonar_sources (key, name, kind, method, enabled, schedule, terms_reviewed_at, terms_note) values
  ('research', 'Research in chat (Claude)', 'local', 'research', true, null, '2026-12-09',
   'Owner decision 2026-12-09: Claude researches public sources in chat and loads leads with source URL and time. No logins, no CAPTCHA, robots.txt respected, no photos kept.'),
  ('manual', 'Staff capture (paste a link)', 'local', 'manual', true, null, '2026-12-09',
   'Staff record a property they saw publicly, with its link. Contact details only as published for that sale.'),
  ('rss-notices', 'Newspaper public notices (RSS)', 'local', 'rss', false, 'daily', null,
   'Generic RSS reader for auction, receivership and court-sale notices. Add each feed in config.feeds and review the paper''s terms before enabling.'),
  ('amcon', 'AMCON asset disposals', 'local', 'public_page', false, 'daily', null, 'Check amcon.com.ng robots.txt and terms before enabling.'),
  ('bank-disposals', 'Bank and mortgage-lender disposals', 'local', 'public_page', false, 'daily', null, 'Per-bank review; owner to approve the list of banks.'),
  ('property-portals', 'Property portals and classifieds', 'local', 'public_page', false, null, '2026-12-09',
   'Skipped: the main portals'' terms forbid automated collection. Use staff capture instead.'),
  ('diaspora-demand', 'Diaspora demand signals', 'international', 'research', false, 'weekly', null, 'Aggregate trends only; no personal profiles.'),
  ('maker-distributors', 'Building-tech makers without a Nigerian distributor', 'international', 'research', true, 'weekly', '2026-12-09',
   'Researched in chat from makers'' own "where to buy" pages; evidence URLs kept.')
on conflict (key) do nothing;

insert into public.duty_rates (category, duty_pct, vat_pct, levies_pct, clearing_pct, note) values
  ('prefab-steel-structures', 20, 7.5, 7, 3, 'SAMPLE: check the current Nigeria Customs tariff (CET) before use.'),
  ('solar-panels', 10, 7.5, 0, 3, 'SAMPLE: check the current tariff and any waivers.'),
  ('water-treatment', 10, 7.5, 7, 3, 'SAMPLE.'),
  ('security-systems', 20, 7.5, 7, 3, 'SAMPLE.'),
  ('building-materials-other', 20, 7.5, 7, 3, 'SAMPLE.')
on conflict (category) do nothing;

insert into public.settings (key, value) values
  ('outreach_paused', 'false'),
  ('outreach_auto_send', '{"email": false, "sms": false, "whatsapp": false}'),
  ('outreach_daily_cap', '{"email": 40, "sms": 20, "whatsapp": 20}'),
  ('outreach_quiet_hours', '{"start": 20, "end": 8}'),
  ('sonar_score_threshold', '60'),
  ('llm_daily_cap_usd', '1')
on conflict (key) do nothing;
