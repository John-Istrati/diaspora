-- Optional seed: demo marketplace listings for quick UI validation

do $$
begin
  if not exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'marketplace_listings'
  ) then
    raise notice 'marketplace_listings table missing. Run 202603010009 + 202603010010 first.';
    return;
  end if;
end;
$$;

with picked_users as (
  select p.id, p.country_id, p.city_id
  from public.profiles p
  where p.country_id is not null
    and p.city_id is not null
  order by p.created_at asc
  limit 12
),
seed_rows as (
  select
    pu.id as author_id,
    pu.country_id,
    pu.city_id,
    v.category::public.marketplace_category as category,
    v.title,
    v.description_html,
    v.price_amount_cents,
    row_number() over () as rn
  from picked_users pu
  cross join lateral (
    values
      ('services', 'Ajutor completare documente locale', '<p>Ofer sprijin practic pentru completarea documentelor locale, programări și traduceri de bază.</p><p>Răspund rapid în română.</p>', 3500),
      ('housing', 'Cameră disponibilă în centru', '<p>Cameră mobilată, aproape de transport public. Prefer persoană liniștită, fără fumători.</p><p>Detalii în privat.</p>', 45000),
      ('jobs', 'Caut electrician autorizat', '<p>Am nevoie de electrician autorizat pentru lucrare mică într-un apartament.</p><p>Accept doar persoane cu experiență.</p>', 9000),
      ('sales', 'Vând bicicletă oraș, stare bună', '<p>Bicicletă întreținută, folosită sezonier. Pot oferi poze suplimentare și probă.</p>', 22000),
      ('auto', 'Servicii transport local aeroport', '<p>Transport local pentru aeroport, curse programate, mașină 7 locuri.</p><p>Preț corect, punctualitate.</p>', 5000),
      ('community', 'Profesor română pentru copii diaspora', '<p>Ședințe individuale sau în grup mic, online sau local, accent pe vorbire și lectură.</p>', 7000)
  ) as v(category, title, description_html, price_amount_cents)
),
limited_rows as (
  select *
  from seed_rows
  where rn <= 12
)
insert into public.marketplace_listings (
  author_id,
  country_id,
  city_id,
  category,
  title,
  description_html,
  price_amount_cents,
  price_currency,
  status,
  approved_by,
  approved_at,
  expires_at,
  created_at,
  updated_at
)
select
  lr.author_id,
  lr.country_id,
  lr.city_id,
  lr.category,
  lr.title,
  lr.description_html,
  lr.price_amount_cents,
  'EUR',
  'published'::public.marketplace_status,
  lr.author_id,
  now() - interval '2 days',
  now() + interval '28 days',
  now() - interval '2 days',
  now() - interval '2 days'
from limited_rows lr
where not exists (
  select 1
  from public.marketplace_listings ml
  where ml.title = lr.title
    and ml.author_id = lr.author_id
);
