-- Admin-friendly posting + welcome seed helper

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

  if public.is_admin(uid) then
    return new;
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

create or replace function public.seed_welcome_threads()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inserted_count integer := 0;
begin
  if uid is null then
    raise exception 'Trebuie autentificare.';
  end if;

  if not public.is_admin(uid) then
    raise exception 'Doar admin poate genera thread-uri de welcome.';
  end if;

  with inserted as (
    insert into public.threads (
      author_id,
      location_country_id,
      location_city_id,
      interest_country_id,
      category,
      title,
      body,
      tags,
      status,
      is_pinned
    )
    select
      uid,
      c.country_id,
      c.id,
      c.country_id,
      'community'::public.thread_category,
      format('Bun venit în %s!', c.name),
      format(
        'Acesta este thread-ul oficial de bun venit pentru comunitatea românească din %s. Prezintă-te, pune prima întrebare și ajută pe cineva nou.',
        c.name
      ),
      array['welcome', 'comunitate']::text[],
      'open'::public.thread_status,
      true
    from public.cities c
    where not exists (
      select 1
      from public.threads t
      where t.location_city_id = c.id
        and t.is_pinned = true
        and t.title = format('Bun venit în %s!', c.name)
        and t.status <> 'removed'
    )
    returning id
  )
  select count(*) into inserted_count from inserted;

  return inserted_count;
end;
$$;

grant execute on function public.seed_welcome_threads() to authenticated;
