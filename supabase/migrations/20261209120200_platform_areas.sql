-- Areas from src/data/places.ts (the public area pages). Keep the two in step.
insert into public.areas (city_slug, slug, name, lat, lng) values
  ('abuja', 'maitama', 'Maitama', 9.088, 7.4935),
  ('abuja', 'asokoro', 'Asokoro', 9.043, 7.532),
  ('abuja', 'wuse-2', 'Wuse 2', 9.079, 7.473),
  ('abuja', 'katampe-extension', 'Katampe Extension', 9.118, 7.462),
  ('abuja', 'guzape', 'Guzape', 9.017, 7.51),
  ('abuja', 'jabi', 'Jabi', 9.07, 7.425),
  ('abuja', 'gwarinpa', 'Gwarinpa', 9.108, 7.41),
  ('abuja', 'life-camp', 'Life Camp', 9.08, 7.405),
  ('abuja', 'lokogoma', 'Lokogoma', 8.98, 7.45),
  ('abuja', 'kubwa', 'Kubwa', 9.155, 7.34),
  ('lagos', 'ikoyi', 'Ikoyi', 6.452, 3.435),
  ('lagos', 'lekki-phase-1', 'Lekki Phase 1', 6.447, 3.473),
  ('lagos', 'victoria-island', 'Victoria Island', 6.428, 3.422),
  ('lagos', 'ajah', 'Ajah', 6.467, 3.57),
  ('port-harcourt', 'gra-phase-2', 'GRA Phase 2', 4.815, 7.0)
on conflict (city_slug, slug) do update set name = excluded.name, lat = excluded.lat, lng = excluded.lng;
