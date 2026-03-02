-- Marketplace RLS, anti-spam helpers and lifecycle functions

create or replace function public.is_marketplace_moderator(input_user uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = input_user
      and p.role::text in ('admin', 'super_admin')
  );
$$;

create or replace function public.can_publish_marketplace(input_user uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  email_confirmed_at timestamptz;
  profile_created_at timestamptz;
begin
  if input_user is null then
    return false;
  end if;

  select u.email_confirmed_at
  into email_confirmed_at
  from auth.users u
  where u.id = input_user;

  select p.created_at
  into profile_created_at
  from public.profiles p
  where p.id = input_user;

  if email_confirmed_at is null then
    return false;
  end if;

  if profile_created_at is null or profile_created_at > now() - interval '24 hours' then
    return false;
  end if;

  if public.is_banned(input_user) then
    return false;
  end if;

  return true;
end;
$$;

create or replace function public.expire_marketplace_listings()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer := 0;
begin
  update public.marketplace_listings
  set status = 'expired',
      updated_at = now(),
      moderation_reason = coalesce(moderation_reason, 'Expirat automat după 30 zile.')
  where status = 'published'
    and expires_at is not null
    and expires_at <= now();

  get diagnostics affected = row_count;
  return affected;
end;
$$;

create or replace function public.marketplace_set_expiry_fields()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' then
    if new.approved_at is null then
      new.approved_at = now();
    end if;

    if tg_op = 'INSERT' or old.status <> 'published' or new.expires_at is null then
      new.expires_at = new.approved_at + interval '30 days';
    end if;
  elsif new.status in ('rejected', 'expired', 'removed') then
    if new.expires_at is null then
      new.expires_at = now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists marketplace_listings_updated_at on public.marketplace_listings;
create trigger marketplace_listings_updated_at
before update on public.marketplace_listings
for each row execute function public.touch_updated_at();

drop trigger if exists marketplace_listings_expiry on public.marketplace_listings;
create trigger marketplace_listings_expiry
before insert or update on public.marketplace_listings
for each row execute function public.marketplace_set_expiry_fields();

drop trigger if exists marketplace_payments_updated_at on public.marketplace_payments;
create trigger marketplace_payments_updated_at
before update on public.marketplace_payments
for each row execute function public.touch_updated_at();

drop trigger if exists marketplace_reports_updated_at on public.marketplace_reports;
create trigger marketplace_reports_updated_at
before update on public.marketplace_reports
for each row execute function public.touch_updated_at();

alter table public.marketplace_listings enable row level security;
alter table public.marketplace_listing_images enable row level security;
alter table public.marketplace_payments enable row level security;
alter table public.marketplace_reports enable row level security;

drop policy if exists "marketplace listings public published read" on public.marketplace_listings;
create policy "marketplace listings public published read"
on public.marketplace_listings for select
using (
  status = 'published'
  and (expires_at is null or expires_at > now())
);

drop policy if exists "marketplace listings author read own" on public.marketplace_listings;
create policy "marketplace listings author read own"
on public.marketplace_listings for select
using (auth.uid() = author_id);

drop policy if exists "marketplace listings author create draft" on public.marketplace_listings;
create policy "marketplace listings author create draft"
on public.marketplace_listings for insert
with check (
  auth.uid() = author_id
  and status = 'draft'
  and public.can_publish_marketplace(auth.uid())
);

drop policy if exists "marketplace listings author update own prepublish" on public.marketplace_listings;
create policy "marketplace listings author update own prepublish"
on public.marketplace_listings for update
using (
  auth.uid() = author_id
  and status in ('draft', 'payment_pending', 'rejected', 'expired')
)
with check (
  auth.uid() = author_id
  and status in ('draft', 'payment_pending', 'rejected', 'expired')
);

drop policy if exists "marketplace listings author delete own draft" on public.marketplace_listings;
create policy "marketplace listings author delete own draft"
on public.marketplace_listings for delete
using (
  auth.uid() = author_id
  and status in ('draft', 'rejected', 'expired')
);

drop policy if exists "marketplace listings moderator all" on public.marketplace_listings;
create policy "marketplace listings moderator all"
on public.marketplace_listings for all
using (public.is_marketplace_moderator(auth.uid()))
with check (public.is_marketplace_moderator(auth.uid()));

drop policy if exists "marketplace images public read" on public.marketplace_listing_images;
create policy "marketplace images public read"
on public.marketplace_listing_images for select
using (true);

drop policy if exists "marketplace images owner insert" on public.marketplace_listing_images;
create policy "marketplace images owner insert"
on public.marketplace_listing_images for insert
with check (
  exists (
    select 1
    from public.marketplace_listings ml
    where ml.id = listing_id
      and (ml.author_id = auth.uid() or public.is_marketplace_moderator(auth.uid()))
  )
);

drop policy if exists "marketplace images owner update delete" on public.marketplace_listing_images;
create policy "marketplace images owner update delete"
on public.marketplace_listing_images for all
using (
  exists (
    select 1
    from public.marketplace_listings ml
    where ml.id = listing_id
      and (ml.author_id = auth.uid() or public.is_marketplace_moderator(auth.uid()))
  )
)
with check (
  exists (
    select 1
    from public.marketplace_listings ml
    where ml.id = listing_id
      and (ml.author_id = auth.uid() or public.is_marketplace_moderator(auth.uid()))
  )
);

drop policy if exists "marketplace payments author or moderator read" on public.marketplace_payments;
create policy "marketplace payments author or moderator read"
on public.marketplace_payments for select
using (auth.uid() = author_id or public.is_marketplace_moderator(auth.uid()));

drop policy if exists "marketplace payments moderator manage" on public.marketplace_payments;
create policy "marketplace payments moderator manage"
on public.marketplace_payments for all
using (public.is_marketplace_moderator(auth.uid()))
with check (public.is_marketplace_moderator(auth.uid()));

drop policy if exists "marketplace reports reporter or moderator read" on public.marketplace_reports;
create policy "marketplace reports reporter or moderator read"
on public.marketplace_reports for select
using (auth.uid() = reporter_id or public.is_marketplace_moderator(auth.uid()));

drop policy if exists "marketplace reports reporter create" on public.marketplace_reports;
create policy "marketplace reports reporter create"
on public.marketplace_reports for insert
with check (auth.uid() = reporter_id);

drop policy if exists "marketplace reports moderator update" on public.marketplace_reports;
create policy "marketplace reports moderator update"
on public.marketplace_reports for update
using (public.is_marketplace_moderator(auth.uid()))
with check (public.is_marketplace_moderator(auth.uid()));

grant execute on function public.can_publish_marketplace(uuid) to authenticated;
grant execute on function public.is_marketplace_moderator(uuid) to authenticated;
grant execute on function public.expire_marketplace_listings() to authenticated;
