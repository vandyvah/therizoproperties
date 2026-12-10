-- Phase 5: the public site reads live listings from the database.
--
-- public_listings: one row per listing that is public right now (live, verified,
-- paid, not expired: listing_is_public). Only the columns the public pages show.
-- Never exposed: the street address, the lister's account id, email or phone.
-- A private owner is shown as "Private owner", never by name (NDPA); agents and
-- developers are shown by company (or name), as they advertise professionally.
--
-- price_reports: one row per monthly edition of a city price report, frozen when
-- the month closes, so the dated archive never changes after publication.

create or replace view public.public_listings
with (security_invoker = false) as
select
  l.id,
  l.short_id,
  l.slug,
  l.title,
  l.purpose,
  l.kind,
  l.price_ngn,
  l.price_period,
  l.bedrooms,
  l.bathrooms,
  l.size_sqm,
  l.plot_sqm,
  l.parking,
  l.furnishing,
  l.completion,
  l.title_type,
  l.features,
  l.description,
  l.city_slug,
  a.slug as area_slug,
  l.lat,
  l.lng,
  l.source = 'therizo_owned' as therizo_owned,
  (l.featured_until is not null and l.featured_until > now()) as featured,
  l.live_since,
  l.updated_at,
  l.expires_at,
  l.is_sample,
  case when l.source = 'therizo_owned' then 'therizo' else coalesce(p.account_type::text, 'owner') end as lister_type,
  case
    when l.source = 'therizo_owned' then 'Therizo Property Development Ltd'
    when p.account_type in ('agent', 'developer') then coalesce(nullif(p.company, ''), p.full_name)
    else 'Private owner'
  end as lister_name,
  case when p.account_type in ('agent', 'developer') then nullif(p.company, '') end as lister_company,
  case when p.account_type = 'agent' and p.agent_reg_number is not null
       then trim(coalesce(p.agent_reg_body, '') || ' ' || p.agent_reg_number) end as lister_registration,
  coalesce(p.phone_verified_at, p.created_at)::date as lister_verified_since,
  (select count(*) from public.listings o
    where o.lister_id is not distinct from l.lister_id and l.lister_id is not null and public.listing_is_public(o))::int as lister_listings_count
from public.listings l
join public.areas a on a.id = l.area_id
left join public.profiles p on p.user_id = l.lister_id
where public.listing_is_public(l);

comment on view public.public_listings is
  'Live, verified, paid listings with the columns the public site shows. No address, no lister contact details.';
grant select on public.public_listings to anon, authenticated;

-- ---------------------------------------------------------------- price report editions
create table public.price_reports (
  city_slug text not null references public.cities(slug),
  edition date not null check (extract(day from edition) = 1),   -- first day of the month covered
  listing_count int not null check (listing_count >= 0),
  data jsonb not null,                                          -- the computed report, as published
  method_version text not null,
  is_sample boolean not null default false,
  published_at timestamptz not null default now(),
  primary key (city_slug, edition)
);
alter table public.price_reports enable row level security;
create policy "price reports are public" on public.price_reports for select using (true);
-- Written only by the monthly job (service role). Editions are never edited afterwards.
create trigger price_reports_frozen before update on public.price_reports
  for each row execute function public.forbid_change();
