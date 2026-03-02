-- Marketplace core schema: paid local listings, payments, reports

do $$
begin
  if not exists (select 1 from pg_type where typname = 'marketplace_category') then
    create type public.marketplace_category as enum ('sales', 'services', 'jobs', 'housing', 'auto', 'community');
  end if;

  if not exists (select 1 from pg_type where typname = 'marketplace_status') then
    create type public.marketplace_status as enum (
      'draft',
      'payment_pending',
      'under_review',
      'published',
      'rejected',
      'expired',
      'removed'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'marketplace_payment_status') then
    create type public.marketplace_payment_status as enum ('created', 'paid', 'refunded', 'failed', 'expired');
  end if;
end;
$$;

create table if not exists public.marketplace_listings (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  country_id bigint not null references public.countries(id) on delete restrict,
  city_id bigint not null references public.cities(id) on delete restrict,
  category public.marketplace_category not null,
  title text not null check (char_length(title) between 8 and 180),
  description_html text not null check (char_length(description_html) between 30 and 50000),
  price_amount_cents integer not null check (price_amount_cents > 0 and price_amount_cents <= 100000000),
  price_currency text not null default 'EUR' check (price_currency in ('EUR')),
  contact_phone text,
  status public.marketplace_status not null default 'draft',
  moderation_reason text,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_listing_images (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.marketplace_listings(id) on delete cascade,
  image_url text not null,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);

create table if not exists public.marketplace_payments (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.marketplace_listings(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  stripe_checkout_session_id text not null,
  stripe_payment_intent_id text,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'EUR' check (currency in ('EUR')),
  payment_status public.marketplace_payment_status not null default 'created',
  refund_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (stripe_checkout_session_id)
);

create table if not exists public.marketplace_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id bigint not null references public.marketplace_listings(id) on delete cascade,
  reason text not null check (char_length(reason) between 2 and 80),
  details text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_id, listing_id, reason)
);

create index if not exists marketplace_listings_status_idx on public.marketplace_listings(status, created_at desc);
create index if not exists marketplace_listings_country_city_idx on public.marketplace_listings(country_id, city_id);
create index if not exists marketplace_listings_author_idx on public.marketplace_listings(author_id, created_at desc);
create index if not exists marketplace_listings_category_idx on public.marketplace_listings(category);
create index if not exists marketplace_listings_expires_idx on public.marketplace_listings(expires_at);
create index if not exists marketplace_images_listing_idx on public.marketplace_listing_images(listing_id, position);
create index if not exists marketplace_payments_author_created_idx on public.marketplace_payments(author_id, created_at desc);
create index if not exists marketplace_payments_listing_idx on public.marketplace_payments(listing_id, created_at desc);
create index if not exists marketplace_reports_status_idx on public.marketplace_reports(status, created_at desc);

create unique index if not exists marketplace_paid_once_per_listing_idx
  on public.marketplace_payments(listing_id)
  where payment_status = 'paid';

create or replace view public.marketplace_listing_overview as
select
  ml.id,
  ml.author_id,
  p.display_name as author_display_name,
  p.is_verified as author_is_verified,
  ml.country_id,
  co.name as country_name,
  ml.city_id,
  ci.name as city_name,
  ml.category,
  ml.title,
  ml.description_html,
  ml.price_amount_cents,
  ml.price_currency,
  ml.contact_phone,
  ml.status,
  ml.moderation_reason,
  ml.approved_by,
  ml.approved_at,
  ml.expires_at,
  ml.created_at,
  ml.updated_at,
  (
    select count(*)::int
    from public.marketplace_listing_images mli
    where mli.listing_id = ml.id
  ) as image_count,
  (
    select count(*)::int
    from public.marketplace_reports mr
    where mr.listing_id = ml.id and mr.status = 'open'
  ) as open_reports_count,
  (
    select mp.payment_status
    from public.marketplace_payments mp
    where mp.listing_id = ml.id
    order by mp.created_at desc
    limit 1
  ) as latest_payment_status
from public.marketplace_listings ml
join public.profiles p on p.id = ml.author_id
join public.countries co on co.id = ml.country_id
join public.cities ci on ci.id = ml.city_id;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'marketplace-images',
  'marketplace-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
