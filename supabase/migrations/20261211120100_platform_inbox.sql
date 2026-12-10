-- Therizo platform, Phase 4b: one staff inbox for the public forms.
-- Enquiries and inspection requests (about a listing), listing reports, fraud reports, contact
-- messages and building-materials requests are stored here by the server (service role) after
-- validation and a per-visitor rate limit. Staff work them as queues in the Command Center.
-- Listers see the enquiries and inspection requests about their own listings, nothing else.
-- Closed items are deleted after the retention period in settings (NDPA: kept no longer than needed).

create table public.inbox_items (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default 'E-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  kind text not null check (kind in ('enquiry', 'inspection', 'listing_report', 'fraud_report', 'contact', 'materials')),
  listing_id uuid references public.listings(id) on delete set null,
  name text,
  email text,
  phone text,
  topic text,                          -- report reason, contact topic, materials timeline…
  body text not null check (char_length(body) between 1 and 5000),
  details jsonb not null default '{}', -- the rest of the form, as submitted
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  resolution text,                     -- reports: what staff decided and why
  assigned_to uuid references auth.users(id) on delete set null,
  ip_hash text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index inbox_queue_idx on public.inbox_items (kind, status, created_at desc);
create index inbox_listing_idx on public.inbox_items (listing_id);
create index inbox_rate_idx on public.inbox_items (ip_hash, created_at);
create trigger inbox_touch before update on public.inbox_items
  for each row execute function public.touch_updated_at();

create or replace function public.inbox_closed_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'closed' and old.status is distinct from 'closed' then new.closed_at := now(); end if;
  if new.status <> 'closed' then new.closed_at := null; end if;
  if new.kind = 'listing_report' and new.status = 'closed' and coalesce(btrim(new.resolution), '') = '' then
    raise exception 'Say what was decided before closing a report';
  end if;
  return new;
end $$;
create trigger inbox_closing before update on public.inbox_items
  for each row execute function public.inbox_closed_at();

alter table public.inbox_items enable row level security;
create policy "staff manage inbox" on public.inbox_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "listers read enquiries about their listings" on public.inbox_items for select to authenticated
  using (kind in ('enquiry', 'inspection')
         and exists (select 1 from public.listings l where l.id = listing_id and l.lister_id = auth.uid()));
create trigger audit_inbox after update or delete on public.inbox_items
  for each row execute function public.audit_staff_change();

-- Closed items past the retention period; the daily job deletes them.
create or replace function public.purge_closed_inbox()
returns int language plpgsql security definer set search_path = public as $$
declare months int; n int;
begin
  months := coalesce((public.setting('inbox_retention_months') #>> '{}')::int, 24);
  delete from public.inbox_items where status = 'closed' and closed_at < now() - make_interval(months => months);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.purge_closed_inbox() from public, anon, authenticated;
grant execute on function public.purge_closed_inbox() to service_role;

insert into public.settings (key, value) values ('inbox_retention_months', '24'), ('outreach_retention_months', '12') on conflict (key) do nothing;

-- Sonar leads that went nowhere are deleted with their messages, replies and consent links
-- once untouched for the outreach retention period (privacy notice: 12 months). Leads that
-- became a deal or a listing are kept with those records. Opt-outs stay on the suppression
-- list (a one-way hash) so the person is never contacted again.
create or replace function public.purge_old_outreach()
returns int language plpgsql security definer set search_path = public as $$
declare months int; a int; b int;
begin
  months := coalesce((public.setting('outreach_retention_months') #>> '{}')::int, 12);
  delete from public.property_leads
  where updated_at < now() - make_interval(months => months) and acquisition_id is null and listing_id is null and not is_sample;
  get diagnostics a = row_count;
  delete from public.supplier_leads where updated_at < now() - make_interval(months => months) and not is_sample;
  get diagnostics b = row_count;
  return a + b;
end $$;
revoke execute on function public.purge_old_outreach() from public, anon, authenticated;
grant execute on function public.purge_old_outreach() to service_role;

-- Sample purge now also covers the inbox and the sonar leads. Real rows are never touched.
create or replace function public.purge_sample_data()
returns jsonb language plpgsql security definer set search_path = public as $$
declare d int; s int; l int; i int; pl int; sl int;
begin
  if not (public.is_staff() or auth.role() = 'service_role') then raise exception 'Staff only'; end if;
  perform set_config('therizo.purging_samples', 'on', true);
  delete from public.property_leads where is_sample;  get diagnostics pl = row_count;
  delete from public.supplier_leads where is_sample;  get diagnostics sl = row_count;
  delete from public.inbox_items where is_sample;  get diagnostics i = row_count;
  delete from public.acquisitions where is_sample;  get diagnostics d = row_count;
  delete from public.sell_submissions where is_sample;  get diagnostics s = row_count;
  delete from public.listings where is_sample and source = 'therizo_owned';  get diagnostics l = row_count;
  perform set_config('therizo.purging_samples', 'off', true);
  return jsonb_build_object('deals', d, 'submissions', s, 'listings', l, 'inbox_items', i, 'property_leads', pl, 'supplier_leads', sl);
end $$;
