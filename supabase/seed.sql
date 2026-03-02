insert into public.countries (name, code)
values
  ('Germany', 'DE'),
  ('Spain', 'ES'),
  ('Italy', 'IT'),
  ('United Kingdom', 'GB'),
  ('Canada', 'CA')
on conflict (code) do update set name = excluded.name;

with country_map as (
  select id, code from public.countries
)
insert into public.cities (country_id, name, lat, lng)
values
  ((select id from country_map where code = 'DE'), 'Berlin', 52.5200, 13.4050),
  ((select id from country_map where code = 'DE'), 'Munich', 48.1351, 11.5820),
  ((select id from country_map where code = 'DE'), 'Frankfurt', 50.1109, 8.6821),
  ((select id from country_map where code = 'DE'), 'Hamburg', 53.5511, 9.9937),
  ((select id from country_map where code = 'DE'), 'Cologne', 50.9375, 6.9603),

  ((select id from country_map where code = 'ES'), 'Madrid', 40.4168, -3.7038),
  ((select id from country_map where code = 'ES'), 'Barcelona', 41.3874, 2.1686),
  ((select id from country_map where code = 'ES'), 'Valencia', 39.4699, -0.3763),
  ((select id from country_map where code = 'ES'), 'Seville', 37.3891, -5.9845),
  ((select id from country_map where code = 'ES'), 'Malaga', 36.7213, -4.4214),

  ((select id from country_map where code = 'IT'), 'Rome', 41.9028, 12.4964),
  ((select id from country_map where code = 'IT'), 'Milan', 45.4642, 9.1900),
  ((select id from country_map where code = 'IT'), 'Turin', 45.0703, 7.6869),
  ((select id from country_map where code = 'IT'), 'Bologna', 44.4949, 11.3426),
  ((select id from country_map where code = 'IT'), 'Naples', 40.8518, 14.2681),

  ((select id from country_map where code = 'GB'), 'London', 51.5074, -0.1278),
  ((select id from country_map where code = 'GB'), 'Manchester', 53.4808, -2.2426),
  ((select id from country_map where code = 'GB'), 'Birmingham', 52.4862, -1.8904),
  ((select id from country_map where code = 'GB'), 'Liverpool', 53.4084, -2.9916),
  ((select id from country_map where code = 'GB'), 'Leeds', 53.8008, -1.5491),

  ((select id from country_map where code = 'CA'), 'Toronto', 43.6532, -79.3832),
  ((select id from country_map where code = 'CA'), 'Montreal', 45.5017, -73.5673),
  ((select id from country_map where code = 'CA'), 'Vancouver', 49.2827, -123.1207),
  ((select id from country_map where code = 'CA'), 'Calgary', 51.0447, -114.0719),
  ((select id from country_map where code = 'CA'), 'Ottawa', 45.4215, -75.6972)
on conflict (country_id, name) do update
set
  lat = excluded.lat,
  lng = excluded.lng;
