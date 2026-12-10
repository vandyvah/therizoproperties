-- SAMPLE DATA for reviewing the distressed program in the Command Center. NOT a migration.
-- Every row is marked is_sample = true. People, phone numbers and properties are invented.
-- Load:   run this file in the Supabase SQL editor (staging or a branch, not production).
-- Remove: select public.purge_sample_data();   (deletes only rows marked is_sample, with their history)

insert into public.sell_submissions (ref, name, email, phone, city, address, property_type, condition, reason,
  asking_price_ngn, timeline, documents, notes, consent_text, consent_at, status, is_sample, created_at) values
  ('S-SMPL01', 'Sample Seller One', 'sample.seller1@example.com', '+234 800 000 0001', 'abuja', '2nd Avenue, Gwarinpa',
   '4-bed terrace', 'needs-cosmetic-work', 'relocation', 140000000, 'within-1-month', '{c-of-o,survey-plan}',
   'SAMPLE. Relocating to Canada in February. Tenants left in October.', 'SAMPLE consent', now() - interval '1 day', 'new', true, now() - interval '1 day'),
  ('S-SMPL02', 'Sample Seller Two', 'sample.seller2@example.com', '+234 800 000 0002', 'abuja', 'Phase 4, Kubwa',
   '3-bed bungalow on 600 m²', 'needs-major-repairs', 'inheritance', null, 'flexible', '{r-of-o}',
   'SAMPLE. Family estate, three siblings agree to sell. Roof leaks.', 'SAMPLE consent', now() - interval '4 days', 'reviewing', true, now() - interval '4 days'),
  ('S-SMPL03', 'Sample Seller Three', 'sample.seller3@example.com', '+234 800 000 0003', 'abuja', 'Lokogoma',
   'Uncompleted 5-bed duplex', 'uncompleted-building', 'debt', 95000000, 'within-2-weeks', '{governors-consent,building-approval}',
   'SAMPLE. Roofed, no finishing. Bank loan due.', 'SAMPLE consent', now() - interval '9 days', 'new', true, now() - interval '9 days');

-- Deals across the board. The trigger logs each one's creation.
insert into public.acquisitions (ref, title, stage, stage_changed_at, source, city_slug, area_id, kind, title_type, bedrooms, bathrooms,
  asking_price_ngn, est_resale_ngn, repair_budget_ngn, offer_ngn, purchase_price_ngn, owner_name, is_sample) values
  ('D-SMPL01', '4-bed semi-detached, Jabi', 'new', now() - interval '2 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'jabi'), 'semi-detached-duplex', 'Certificate of Occupancy (C of O)', 4, 4,
   180000000, null, null, null, null, 'Sample Owner A', true),
  ('D-SMPL02', '3-bed flat, Wuse 2', 'reviewing', now() - interval '5 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'wuse-2'), 'apartment', 'Certificate of Occupancy (C of O)', 3, 3,
   120000000, 165000000, 15000000, null, null, 'Sample Owner B', true),
  ('D-SMPL03', 'Bungalow on 900 m², Kubwa', 'title_check', now() - interval '8 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'kubwa'), 'bungalow', 'Right of Occupancy (R of O)', 3, 2,
   65000000, 110000000, 18000000, null, null, 'Sample Owner C', true),
  ('D-SMPL04', '5-bed detached, Lokogoma', 'offer_made', now() - interval '3 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'lokogoma'), 'detached-duplex', 'Governor''s Consent', 5, 5,
   150000000, 230000000, 30000000, 128000000, null, 'Sample Owner D', true),
  ('D-SMPL05', '4-bed terrace, Gwarinpa', 'renovating', now() - interval '20 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'gwarinpa'), 'terrace', 'Certificate of Occupancy (C of O)', 4, 4,
   130000000, 195000000, 22000000, 112000000, 110000000, 'Sample Owner E', true),
  ('D-SMPL06', 'Plot of 1,000 m², Guzape', 'dropped', now() - interval '12 days', 'staff', 'abuja',
   (select id from public.areas where city_slug = 'abuja' and slug = 'guzape'), 'land', null, null, null,
   90000000, null, null, null, null, 'Sample Owner F', true);
update public.acquisitions set dropped_reason = 'SAMPLE. Registry search showed a second claimant.' where ref = 'D-SMPL06';

insert into public.acquisition_notes (acquisition_id, body)
select id, 'SAMPLE. Seller will accept a quick cash sale. Viewing booked for Saturday 10am.' from public.acquisitions where ref = 'D-SMPL04';
insert into public.acquisition_notes (acquisition_id, body)
select id, 'SAMPLE. Roof, kitchen and both bathrooms under way. Contractor says 6 weeks.' from public.acquisitions where ref = 'D-SMPL05';
