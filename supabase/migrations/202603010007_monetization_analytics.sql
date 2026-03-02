-- Analytics + monetization telemetry for super admin dashboard

create table if not exists public.page_view_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  session_id text,
  path text not null,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.monetization_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('ad_impression', 'ad_click', 'ad_revenue')),
  ad_network text,
  slot text,
  path text,
  value numeric(12,4),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists page_view_events_created_idx on public.page_view_events(created_at desc);
create index if not exists page_view_events_path_idx on public.page_view_events(path);
create index if not exists monetization_events_created_idx on public.monetization_events(created_at desc);
create index if not exists monetization_events_type_idx on public.monetization_events(event_type);
create index if not exists monetization_events_slot_idx on public.monetization_events(slot);

alter table public.page_view_events enable row level security;
alter table public.monetization_events enable row level security;

drop policy if exists "page views super admin read" on public.page_view_events;
create policy "page views super admin read"
on public.page_view_events for select
using (public.is_super_admin(auth.uid()));

drop policy if exists "monetization events super admin read" on public.monetization_events;
create policy "monetization events super admin read"
on public.monetization_events for select
using (public.is_super_admin(auth.uid()));
