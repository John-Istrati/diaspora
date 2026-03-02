create table if not exists public.news_items (
  id bigint generated always as identity primary key,
  source_name text not null,
  source_url text,
  title text not null,
  url text not null unique,
  snippet text not null,
  matched_keywords text[] not null default array[]::text[],
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_items_published_idx on public.news_items (published_at desc nulls last);
create index if not exists news_items_created_idx on public.news_items (created_at desc);
create index if not exists news_items_title_trgm_idx on public.news_items using gin (title gin_trgm_ops);

create trigger news_items_updated_at
before update on public.news_items
for each row execute function public.touch_updated_at();

alter table public.news_items enable row level security;

create policy "news public read"
on public.news_items for select
using (true);

create policy "news admin write"
on public.news_items for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));
