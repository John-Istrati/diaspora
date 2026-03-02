-- Super admin role, recovery contacts, AI assistant logs

do $$
begin
  if exists (
    select 1
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    where t.typname = 'app_role' and e.enumlabel = 'super_admin'
  ) then
    null;
  else
    alter type public.app_role add value 'super_admin';
  end if;
end;
$$;

alter table public.profiles
  add column if not exists recovery_email text,
  add column if not exists recovery_phone text;

create table if not exists public.ai_assistant_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  model text not null,
  user_message text not null,
  assistant_message text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_assistant_logs_created_idx
  on public.ai_assistant_logs(created_at desc);

create or replace function public.is_admin(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = input_user and p.role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = input_user and p.role = 'super_admin'
  );
$$;

alter table public.ai_assistant_logs enable row level security;

create policy "ai logs super admin read"
on public.ai_assistant_logs for select
using (public.is_super_admin(auth.uid()));

create policy "ai logs super admin insert"
on public.ai_assistant_logs for insert
with check (public.is_super_admin(auth.uid()) and auth.uid() = user_id);

grant select, insert on public.ai_assistant_logs to authenticated;
grant usage, select on sequence public.ai_assistant_logs_id_seq to authenticated;
