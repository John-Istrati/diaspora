-- Blog module: approved authors, rich posts, likes, filters, image bucket

do $$
begin
  if not exists (select 1 from pg_type where typname = 'blog_post_status') then
    create type public.blog_post_status as enum ('draft', 'published', 'removed');
  end if;
end;
$$;

create table if not exists public.blog_author_approvals (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  approved_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  country_id bigint references public.countries(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  subject text not null check (char_length(subject) between 2 and 80),
  title text not null check (char_length(title) between 8 and 180),
  body_html text not null check (char_length(body_html) between 30 and 50000),
  cover_image_url text,
  status public.blog_post_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.blog_post_likes (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.blog_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists blog_posts_author_idx on public.blog_posts(author_id, created_at desc);
create index if not exists blog_posts_country_city_idx on public.blog_posts(country_id, city_id);
create index if not exists blog_posts_subject_idx on public.blog_posts(subject);
create index if not exists blog_posts_status_published_idx on public.blog_posts(status, published_at desc);
create index if not exists blog_post_likes_post_idx on public.blog_post_likes(post_id);

create or replace function public.is_blog_author(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.blog_author_approvals b
    where b.user_id = input_user
  );
$$;

create or replace function public.blog_posts_set_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;

  if new.status <> 'published' and tg_op = 'INSERT' then
    new.published_at = null;
  end if;

  return new;
end;
$$;

drop trigger if exists blog_posts_updated_at on public.blog_posts;
create trigger blog_posts_updated_at
before update on public.blog_posts
for each row execute function public.touch_updated_at();

drop trigger if exists blog_posts_publish_at on public.blog_posts;
create trigger blog_posts_publish_at
before insert or update on public.blog_posts
for each row execute function public.blog_posts_set_published_at();

create or replace view public.blog_post_overview as
select
  bp.id,
  bp.author_id,
  p.display_name as author_display_name,
  p.is_verified as author_is_verified,
  bp.country_id,
  co.name as country_name,
  bp.city_id,
  ci.name as city_name,
  bp.subject,
  bp.title,
  bp.body_html,
  bp.cover_image_url,
  bp.status,
  bp.published_at,
  bp.created_at,
  bp.updated_at,
  count(bl.id)::int as like_count
from public.blog_posts bp
join public.profiles p on p.id = bp.author_id
left join public.countries co on co.id = bp.country_id
left join public.cities ci on ci.id = bp.city_id
left join public.blog_post_likes bl on bl.post_id = bp.id
group by
  bp.id,
  p.display_name,
  p.is_verified,
  co.name,
  ci.name;

alter table public.blog_author_approvals enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_post_likes enable row level security;

drop policy if exists "blog approvals self/admin read" on public.blog_author_approvals;
create policy "blog approvals self/admin read"
on public.blog_author_approvals for select
using (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "blog approvals super admin manage" on public.blog_author_approvals;
create policy "blog approvals super admin manage"
on public.blog_author_approvals for all
using (public.is_super_admin(auth.uid()))
with check (public.is_super_admin(auth.uid()));

drop policy if exists "blog posts read published or own/admin" on public.blog_posts;
create policy "blog posts read published or own/admin"
on public.blog_posts for select
using (status = 'published' or auth.uid() = author_id or public.is_admin(auth.uid()));

drop policy if exists "blog posts insert approved author" on public.blog_posts;
create policy "blog posts insert approved author"
on public.blog_posts for insert
with check (
  auth.uid() = author_id
  and (
    public.is_blog_author(auth.uid())
    or public.is_admin(auth.uid())
  )
);

drop policy if exists "blog posts update own or admin" on public.blog_posts;
create policy "blog posts update own or admin"
on public.blog_posts for update
using (
  public.is_admin(auth.uid())
  or (
    auth.uid() = author_id
    and status <> 'removed'
    and (public.is_blog_author(auth.uid()) or public.is_admin(auth.uid()))
  )
)
with check (
  public.is_admin(auth.uid())
  or (
    auth.uid() = author_id
    and (public.is_blog_author(auth.uid()) or public.is_admin(auth.uid()))
  )
);

drop policy if exists "blog likes public read" on public.blog_post_likes;
create policy "blog likes public read"
on public.blog_post_likes for select
using (true);

drop policy if exists "blog likes insert own" on public.blog_post_likes;
create policy "blog likes insert own"
on public.blog_post_likes for insert
with check (auth.uid() = user_id);

drop policy if exists "blog likes delete own or admin" on public.blog_post_likes;
create policy "blog likes delete own or admin"
on public.blog_post_likes for delete
using (auth.uid() = user_id or public.is_admin(auth.uid()));

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'blog-images',
  'blog-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
