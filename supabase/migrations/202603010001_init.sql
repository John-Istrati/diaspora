-- Diaspora Hub MVP schema + RLS

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('user', 'admin');
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'thread_category') then
    create type public.thread_category as enum ('travel', 'documents', 'housing', 'jobs', 'health', 'community', 'other');
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'thread_status') then
    create type public.thread_status as enum ('open', 'locked', 'removed');
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'comment_status') then
    create type public.comment_status as enum ('active', 'removed');
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'report_target_type') then
    create type public.report_target_type as enum ('thread', 'comment', 'user');
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type public.report_status as enum ('open', 'closed');
  end if;
end;
$$;

create table if not exists public.countries (
  id bigint generated always as identity primary key,
  name text not null unique,
  code text not null unique check (char_length(code) between 2 and 3)
);

create table if not exists public.cities (
  id bigint generated always as identity primary key,
  country_id bigint not null references public.countries(id) on delete cascade,
  name text not null,
  lat double precision,
  lng double precision,
  unique (country_id, name)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 3 and 40),
  bio text,
  country_id bigint references public.countries(id),
  city_id bigint references public.cities(id),
  languages text[] not null default array['Română']::text[],
  is_verified boolean not null default false,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.threads (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles(id) on delete cascade,
  location_country_id bigint not null references public.countries(id),
  location_city_id bigint not null references public.cities(id),
  interest_country_id bigint not null references public.countries(id),
  category public.thread_category not null,
  title text not null check (char_length(title) between 5 and 160),
  body text not null check (char_length(body) between 10 and 4000),
  tags text[] not null default array[]::text[],
  status public.thread_status not null default 'open',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  thread_id bigint not null references public.threads(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_comment_id bigint references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  status public.comment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.likes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  thread_id bigint references public.threads(id) on delete cascade,
  comment_id bigint references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (
    (thread_id is not null and comment_id is null)
    or (thread_id is null and comment_id is not null)
  )
);

create unique index if not exists likes_user_thread_unique
  on public.likes(user_id, thread_id) where thread_id is not null;

create unique index if not exists likes_user_comment_unique
  on public.likes(user_id, comment_id) where comment_id is not null;

create table if not exists public.conversations (
  id bigint generated always as identity primary key,
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a <> user_b),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type public.report_target_type not null,
  target_id text not null,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.bans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists public.city_ambassadors (
  city_id bigint primary key references public.cities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now()
);

create index if not exists profiles_city_idx on public.profiles(city_id);
create index if not exists profiles_country_idx on public.profiles(country_id);
create index if not exists threads_location_city_idx on public.threads(location_city_id, created_at desc);
create index if not exists threads_interest_country_idx on public.threads(interest_country_id);
create index if not exists threads_last_activity_idx on public.threads(last_activity_at desc);
create index if not exists threads_title_trgm_idx on public.threads using gin (title gin_trgm_ops);
create index if not exists comments_thread_idx on public.comments(thread_id, created_at asc);
create index if not exists comments_author_idx on public.comments(author_id);
create index if not exists messages_conversation_idx on public.messages(conversation_id, created_at asc);
create index if not exists messages_sender_created_idx on public.messages(sender_id, created_at desc);
create index if not exists reports_status_created_idx on public.reports(status, created_at desc);
create index if not exists bans_user_idx on public.bans(user_id, created_at desc);

create or replace function public.is_admin(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = input_user and p.role = 'admin'
  );
$$;

create or replace function public.is_banned(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.bans b
    where b.user_id = input_user
      and (b.expires_at is null or b.expires_at > now())
  );
$$;

create or replace function public.is_conversation_participant(conv_id bigint, input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.conversations c
    where c.id = conv_id
      and (c.user_a = input_user or c.user_b = input_user)
  );
$$;

create or replace function public.count_urls(input_text text)
returns integer
language sql
immutable
as $$
  select count(*)::integer
  from regexp_matches(lower(coalesce(input_text, '')), '(https?://|www\.)', 'g');
$$;

create or replace function public.is_spammy_content(input_text text)
returns boolean
language plpgsql
immutable
as $$
declare
  normalized text := lower(coalesce(input_text, ''));
begin
  if public.count_urls(normalized) >= 4 then
    return true;
  end if;

  if normalized ~ '(.)\1\1\1\1\1' then
    return true;
  end if;

  if normalized ~ '(gratis\s+urgent|crypto\s+profit|click\s+aici|whatsapp\s+urgent|loan\s+fast)' then
    return true;
  end if;

  return false;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_deep_comment_replies()
returns trigger
language plpgsql
as $$
declare
  parent_parent bigint;
begin
  if new.parent_comment_id is null then
    return new;
  end if;

  select c.parent_comment_id into parent_parent
  from public.comments c
  where c.id = new.parent_comment_id;

  if parent_parent is not null then
    raise exception 'Răspunsurile sunt permise doar pe un nivel.';
  end if;

  return new;
end;
$$;

create or replace function public.enforce_posting_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  is_new_user boolean := false;
  email_verified boolean := false;
  thread_count_today integer := 0;
  comment_count_today integer := 0;
  thread_status_value public.thread_status;
begin
  if uid is null then
    raise exception 'Trebuie autentificare.';
  end if;

  if public.is_banned(uid) then
    raise exception 'Contul este restricționat de moderare.';
  end if;

  select (u.email_confirmed_at is not null) into email_verified
  from auth.users u
  where u.id = uid;

  if not coalesce(email_verified, false) then
    raise exception 'Confirmă emailul înainte de postare.';
  end if;

  select coalesce((p.created_at > now() - interval '24 hours'), true) into is_new_user
  from public.profiles p
  where p.id = uid;

  if tg_table_name = 'threads' then
    if is_new_user then
      select count(*) into thread_count_today
      from public.threads t
      where t.author_id = uid
        and t.created_at >= date_trunc('day', now())
        and t.status <> 'removed';

      if thread_count_today >= 1 then
        raise exception 'Utilizatorii noi pot crea maximum 1 thread/zi în primele 24h.';
      end if;
    end if;
  end if;

  if tg_table_name = 'comments' then
    select t.status into thread_status_value
    from public.threads t
    where t.id = new.thread_id;

    if thread_status_value is null or thread_status_value <> 'open' then
      raise exception 'Nu poți comenta pe thread blocat sau inexistent.';
    end if;

    if is_new_user then
      select count(*) into comment_count_today
      from public.comments c
      where c.author_id = uid
        and c.created_at >= date_trunc('day', now())
        and c.status = 'active';

      if comment_count_today >= 5 then
        raise exception 'Utilizatorii noi pot crea maximum 5 comentarii/zi în primele 24h.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.auto_flag_spam_content()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  content text;
  target_text text;
begin
  if tg_table_name = 'threads' then
    content := coalesce(new.title, '') || ' ' || coalesce(new.body, '');
    if public.is_spammy_content(content) then
      insert into public.reports (reporter_id, target_type, target_id, reason, details)
      values (null, 'thread', new.id::text, 'auto-flag', 'Conținut marcat automat ca spam (heuristic).');
    end if;
  elsif tg_table_name = 'comments' then
    target_text := coalesce(new.body, '');
    if public.is_spammy_content(target_text) then
      insert into public.reports (reporter_id, target_type, target_id, reason, details)
      values (null, 'comment', new.id::text, 'auto-flag', 'Comentariu marcat automat ca spam (heuristic).');
    end if;
  end if;

  return null;
end;
$$;

create or replace function public.enforce_message_rate_limit()
returns trigger
language plpgsql
as $$
declare
  recent_count integer;
begin
  if public.is_banned(new.sender_id) then
    raise exception 'Contul este restricționat de moderare.';
  end if;

  select count(*) into recent_count
  from public.messages m
  where m.sender_id = new.sender_id
    and m.created_at > now() - interval '1 minute';

  if recent_count >= 20 then
    raise exception 'Prea multe mesaje. Încearcă din nou într-un minut.';
  end if;

  return new;
end;
$$;

create or replace function public.touch_thread_activity()
returns trigger
language plpgsql
as $$
begin
  update public.threads
  set last_activity_at = now(), updated_at = now()
  where id = coalesce(new.thread_id, old.thread_id);

  return coalesce(new, old);
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, languages)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    array['Română']::text[]
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Views for directory and thread list
create or replace view public.city_directory_stats as
select
  c.country_id,
  co.name as country_name,
  c.id as city_id,
  c.name as city_name,
  count(distinct p.id)::int as registered_users_count,
  count(distinct t.id) filter (
    where t.created_at >= now() - interval '30 days' and t.status <> 'removed'
  )::int as active_threads_30d_count,
  max(t.last_activity_at) as latest_activity_at
from public.cities c
join public.countries co on co.id = c.country_id
left join public.profiles p on p.city_id = c.id
left join public.threads t on t.location_city_id = c.id
group by c.country_id, co.name, c.id, c.name;

create or replace view public.thread_overview as
select
  t.id,
  t.author_id,
  p.display_name as author_display_name,
  t.location_country_id,
  t.location_city_id,
  t.interest_country_id,
  t.category,
  t.title,
  t.body,
  t.tags,
  t.status,
  t.is_pinned,
  t.created_at,
  t.updated_at,
  t.last_activity_at,
  count(c.id) filter (where c.status = 'active')::int as replies_count
from public.threads t
join public.profiles p on p.id = t.author_id
left join public.comments c on c.thread_id = t.id
group by t.id, p.display_name;

-- Triggers
create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger threads_updated_at
before update on public.threads
for each row execute function public.touch_updated_at();

create trigger comments_updated_at
before update on public.comments
for each row execute function public.touch_updated_at();

create trigger comments_reply_depth_guard
before insert on public.comments
for each row execute function public.prevent_deep_comment_replies();

create trigger threads_posting_guard
before insert on public.threads
for each row execute function public.enforce_posting_rules();

create trigger comments_posting_guard
before insert on public.comments
for each row execute function public.enforce_posting_rules();

create trigger threads_spam_autoflag
after insert on public.threads
for each row execute function public.auto_flag_spam_content();

create trigger comments_spam_autoflag
after insert on public.comments
for each row execute function public.auto_flag_spam_content();

create trigger comments_touch_thread_insert
after insert on public.comments
for each row execute function public.touch_thread_activity();

create trigger comments_touch_thread_update
after update on public.comments
for each row execute function public.touch_thread_activity();

create trigger messages_rate_limit_guard
before insert on public.messages
for each row execute function public.enforce_message_rate_limit();

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- RLS
alter table public.countries enable row level security;
alter table public.cities enable row level security;
alter table public.profiles enable row level security;
alter table public.threads enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.bans enable row level security;
alter table public.city_ambassadors enable row level security;

create policy "countries are public read"
on public.countries for select
using (true);

create policy "cities are public read"
on public.cities for select
using (true);

create policy "countries admin write"
on public.countries for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "cities admin write"
on public.cities for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "profiles public read"
on public.profiles for select
using (true);

create policy "profiles self insert"
on public.profiles for insert
with check (auth.uid() = id or public.is_admin(auth.uid()));

create policy "profiles self or admin update"
on public.profiles for update
using (auth.uid() = id or public.is_admin(auth.uid()))
with check (auth.uid() = id or public.is_admin(auth.uid()));

create policy "threads public read active"
on public.threads for select
using (status <> 'removed');

create policy "threads insert own"
on public.threads for insert
with check (auth.uid() = author_id);

create policy "threads update own within 15m"
on public.threads for update
using (
  auth.uid() = author_id
  and now() <= created_at + interval '15 minutes'
  and status = 'open'
)
with check (
  auth.uid() = author_id
  and now() <= created_at + interval '15 minutes'
);

create policy "threads admin update all"
on public.threads for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "comments public read active"
on public.comments for select
using (status = 'active');

create policy "comments insert own"
on public.comments for insert
with check (auth.uid() = author_id);

create policy "comments update own within 15m"
on public.comments for update
using (
  auth.uid() = author_id
  and now() <= created_at + interval '15 minutes'
  and status = 'active'
)
with check (
  auth.uid() = author_id
  and now() <= created_at + interval '15 minutes'
);

create policy "comments admin update"
on public.comments for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "likes public read"
on public.likes for select
using (true);

create policy "likes insert own"
on public.likes for insert
with check (auth.uid() = user_id);

create policy "likes delete own"
on public.likes for delete
using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "conversations participants read"
on public.conversations for select
using (auth.uid() = user_a or auth.uid() = user_b);

create policy "conversations participants create"
on public.conversations for insert
with check (auth.uid() = user_a or auth.uid() = user_b);

create policy "messages participants read"
on public.messages for select
using (public.is_conversation_participant(conversation_id, auth.uid()));

create policy "messages participants insert"
on public.messages for insert
with check (
  auth.uid() = sender_id
  and public.is_conversation_participant(conversation_id, auth.uid())
);

create policy "reports reporter or admin read"
on public.reports for select
using (auth.uid() = reporter_id or public.is_admin(auth.uid()));

create policy "reports reporter create"
on public.reports for insert
with check (auth.uid() = reporter_id);

create policy "reports admin update"
on public.reports for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "bans admin only"
on public.bans for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "ambassadors public read"
on public.city_ambassadors for select
using (true);

create policy "ambassadors admin write"
on public.city_ambassadors for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- Realtime for messages
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
