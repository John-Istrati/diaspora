-- Profile avatar support for richer user cards

alter table public.profiles
  add column if not exists avatar_url text;
