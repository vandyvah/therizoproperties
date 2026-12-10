-- SAMPLE DATA for reviewing the sonar, outreach and inbox screens. NOT a migration.
-- Every row is marked is_sample = true (or SAMPLE in its text). Properties, people, numbers and
-- links are invented; example.com addresses never reach anyone.
-- Load:   run this file in the Supabase SQL editor (staging or a branch, not production).
-- Remove: select public.purge_sample_data();   (deletes only rows marked is_sample)

insert into public.sonar_runs (source_key, mode, finished_at, items_found, leads_created, duplicates, note)
values ('research', 'research_in_chat', now(), 4, 4, 0, 'SAMPLE run: invented leads for screen review');

insert into public.property_leads (ref, source_key, source_url, found_at, title, description, city_slug, area_id, kind, purpose, bedrooms,
  title_type, price_ngn, est_market_ngn, signals, contact_name, contact_email, contact_phone, contact_source_url, score, subscores, summary, stage, is_sample)
select v.ref, 'research', v.url, now() - v.age, v.title, v.descr, 'abuja', (select id from public.areas where city_slug = 'abuja' and slug = v.area),
  v.kind::public.listing_kind, 'buy', v.beds, v.tt, v.price, v.est, v.signals, v.cname, v.cemail, v.cphone, case when v.cemail is not null or v.cphone is not null then v.url end,
  v.score, v.subs::jsonb, v.summary, v.stage::public.lead_stage, true
from (values
  ('L-SMPL01', 'https://example.com/sample/notice-1', interval '2 hours', 'SAMPLE: 4-bed terrace, Gwarinpa, urgent sale', 'SAMPLE. Owner relocating; priced for a quick sale.', 'gwarinpa', 'terrace', 4,
   'Certificate of Occupancy (C of O)', 95000000::bigint, 130000000::bigint, '{urgent-sale,relocation}'::text[], 'Sample Agent', 'sample.agent1@example.com', null,
   91, '[{"key":"discount","label":"Discount to market","points":30,"max":35,"reason":"27% below an estimated ₦130,000,000"},{"key":"location","label":"Location","points":20,"max":20,"reason":"A target district in a city where Therizo is live"},{"key":"title","label":"Title","points":15,"max":15,"reason":"C of O claimed (still to be checked at the registry)"},{"key":"condition","label":"Condition","points":10,"max":10,"reason":"No renovation mentioned"},{"key":"resale","label":"Resale speed","points":10,"max":10,"reason":"2–4 bedroom homes sell fastest"},{"key":"fit","label":"Fit with Therizo","points":10,"max":10,"reason":"For sale within ₦30m–₦500m"}]',
   'SAMPLE summary: a 4-bedroom terrace advertised about 27% under the area estimate because the owner is relocating. Check the C of O at AGIS first.', 'new'),
  ('L-SMPL02', 'https://example.com/sample/notice-2', interval '1 day', 'SAMPLE: 3-bed bungalow on 600 m², Kubwa, needs repairs', 'SAMPLE. Inherited; roof and wiring need work.', 'kubwa', 'bungalow', 3,
   'Right of Occupancy (R of O)', 38000000, 52000000, '{needs-major-repairs,estate-sale}', null, null, '+234 800 000 0102',
   66, '[{"key":"discount","label":"Discount to market","points":32,"max":35,"reason":"27% below an estimated ₦52,000,000"},{"key":"location","label":"Location","points":20,"max":20,"reason":"A target district"},{"key":"title","label":"Title","points":9,"max":15,"reason":"R of O: needs a full search"},{"key":"condition","label":"Condition","points":4,"max":10,"reason":"Needs major repairs"},{"key":"resale","label":"Resale speed","points":10,"max":10,"reason":"2–4 bedroom homes sell fastest"},{"key":"fit","label":"Fit with Therizo","points":10,"max":10,"reason":"Within range"}]',
   null, 'contacted'),
  ('L-SMPL03', 'https://example.com/sample/notice-3', interval '3 days', 'SAMPLE: bank disposal, 5-bed duplex, Lokogoma', 'SAMPLE. Lender disposal notice.', 'lokogoma', 'detached-duplex', 5,
   'Governor''s Consent', 160000000, 190000000, '{bank-disposal}', null, null, null,
   58, '[]', null, 'new'),
  ('L-SMPL04', 'https://example.com/sample/notice-4', interval '6 days', 'SAMPLE: land with court case, Apo', 'SAMPLE.', 'apo', 'land', null,
   'Allocation letter', 45000000, null, '{court,dispute}', null, null, null,
   22, '[]', null, 'rejected')
) as v(ref, url, age, title, descr, area, kind, beds, tt, price, est, signals, cname, cemail, cphone, score, subs, summary, stage);

update public.property_leads set rejected_reason = 'SAMPLE: court case over the title' where ref = 'L-SMPL04';

insert into public.supplier_leads (ref, source_key, found_at, maker, country, website, category, products, distributor_status, evidence_urls,
  certification_note, fob_price_usd, freight_usd, score, subscores, is_sample)
values ('P-SMPL01', 'maker-distributors', now() - interval '2 days', 'SAMPLE Solar Maker', 'Germany', 'https://example.com/sample-solar', 'solar-panels',
  'SAMPLE. Estate-scale solar kits.', 'NO_DISTRIBUTOR', '{https://example.com/sample-solar/where-to-buy}', 'SONCAP not yet obtained', 12000, 1800, 81, '[]', true);

insert into public.inbox_items (ref, kind, name, email, topic, body, is_sample) values
  ('E-SMPL01', 'contact', 'Sample Visitor', 'sample.visitor@example.com', 'buying', 'SAMPLE. Do you have verified 3-bed flats in Jabi under ₦90m?', true),
  ('E-SMPL02', 'listing_report', null, null, 'asked-for-payment', 'SAMPLE. The agent asked for an inspection fee before showing the house.', true),
  ('E-SMPL03', 'materials', 'Sample Builder', 'sample.builder@example.com', 'this-month', 'SAMPLE. 400 bags of cement and 2 tonnes of 12 mm rebar, Lugbe site.', true);
