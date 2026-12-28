-- Passport: places you've been, season card, photos, friends' scores. Run after 20261029_newsletter.sql. Safe to re-run.
-- Everything starts private. Friends see stamps only when BOTH households switch it on, and photos only one by one.

create or replace function public.season_of(d date) returns text language sql immutable set search_path = public as $$
  select case extract(month from d)::int
    when 12 then extract(year from d)::int || '-winter'
    when 1 then (extract(year from d)::int - 1) || '-winter' when 2 then (extract(year from d)::int - 1) || '-winter'
    when 3 then extract(year from d)::int || '-spring' when 4 then extract(year from d)::int || '-spring' when 5 then extract(year from d)::int || '-spring'
    when 6 then extract(year from d)::int || '-summer' when 7 then extract(year from d)::int || '-summer' when 8 then extract(year from d)::int || '-summer'
    else extract(year from d)::int || '-autumn' end
$$;
create or replace function public.next_morning() returns timestamptz language sql stable set search_path = public as $$
  select (((now() at time zone 'Europe/Zurich')::date + 1) + time '06:00') at time zone 'Europe/Zurich'
$$;

-- 1. Stamps. Each keeps its own title, date and canton: events are deleted once they're over.
create table if not exists public.stamps (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  source text not null check (source in ('event','place','own')),
  ref text check (length(ref) <= 200),
  title text not null check (length(title) between 1 and 200),
  canton text check (canton in ('AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH')),
  boxes text[] not null default '{}' check (cardinality(boxes) <= 6),
  been_on date not null,
  approx boolean not null default false,
  season text not null default '',
  created_at timestamptz not null default now(),
  visible_from timestamptz not null default now(),
  check ((source = 'own') = (ref is null))
);
create unique index if not exists stamps_once on public.stamps(household_id, season, coalesce(ref, lower(title)));
create index if not exists stamps_ref_season on public.stamps(ref, season) where ref is not null;

-- season, time and visibility are decided here, never by the phone
create or replace function public._stamp_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.been_on > (now() at time zone 'Europe/Zurich')::date + 1 then raise exception 'That day has not happened yet'; end if;
  if (select count(*) from stamps where household_id = new.household_id and created_at > now() - interval '1 day') >= 80 then raise exception 'That is a lot of stamps for one day. Please try again tomorrow'; end if;
  new.season := case when new.approx then 'earlier' else public.season_of(new.been_on) end;
  new.created_by := auth.uid(); new.created_at := now(); new.visible_from := public.next_morning();
  return new;
end $$;
drop trigger if exists stamp_guard on public.stamps;
create trigger stamp_guard before insert on public.stamps for each row execute function public._stamp_guard();
revoke execute on function public._stamp_guard() from public, anon, authenticated;

-- 2. Who shares with whom
alter table public.friendships add column if not exists share_stamps boolean not null default false;
grant update (share_stamps) on public.friendships to authenticated;
create table if not exists public.household_blocks (
  household_id uuid not null references public.households(id) on delete cascade,
  blocked_household_id uuid not null references public.households(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (household_id, blocked_household_id)
);
create or replace function public.sees_stamps(p_owner uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships a join friendships b on b.household_id = a.friend_household_id and b.friend_household_id = a.household_id
                 where a.household_id = public.my_household() and a.friend_household_id = p_owner and a.share_stamps and b.share_stamps)
     and not exists (select 1 from household_blocks x where (x.household_id = p_owner and x.blocked_household_id = public.my_household()) or (x.household_id = public.my_household() and x.blocked_household_id = p_owner))
$$;
revoke execute on function public.sees_stamps(uuid) from public, anon;
grant execute on function public.sees_stamps(uuid) to authenticated;

-- 3. Photos: one per stamp, private unless shared
create table if not exists public.stamp_photos (
  id uuid primary key default gen_random_uuid(),
  stamp_id uuid not null unique references public.stamps(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-zA-Z-]{8,60}\.jpg$'),
  shared boolean not null default false,
  hidden boolean not null default false,            -- set by a report, cleared by an admin
  created_at timestamptz not null default now(),
  visible_from timestamptz not null default now()
);
create or replace function public._photo_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if split_part(new.path, '/', 1) <> new.household_id::text then raise exception 'wrong folder'; end if;
  if not exists (select 1 from stamps where id = new.stamp_id and household_id = new.household_id) then raise exception 'not your stamp'; end if;
  if tg_op = 'INSERT' or new.path is distinct from old.path or (new.shared and not old.shared) then new.visible_from := public.next_morning(); end if;
  if tg_op = 'INSERT' then new.hidden := false; end if;
  return new;
end $$;
drop trigger if exists photo_guard on public.stamp_photos;
create trigger photo_guard before insert or update on public.stamp_photos for each row execute function public._photo_guard();
revoke execute on function public._photo_guard() from public, anon, authenticated;

create table if not exists public.photo_reports (
  id bigserial primary key, photo_id uuid references public.stamp_photos(id) on delete cascade,
  by_household uuid references public.households(id) on delete set null, reason text, created_at timestamptz not null default now(), handled boolean not null default false
);

-- 4. "Did you make it?" and saved places
create table if not exists public.outing_prompts (
  household_id uuid not null references public.households(id) on delete cascade,
  event_id text not null check (length(event_id) <= 200), ends_on date not null, answered boolean not null default false,
  snapshot jsonb not null default '{}'::jsonb check (pg_column_size(snapshot) < 3000),
  created_at timestamptz not null default now(), primary key (household_id, event_id)
);
create table if not exists public.saved_places (
  household_id uuid not null references public.households(id) on delete cascade,
  place_id text not null check (length(place_id) <= 120), by_user uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), primary key (household_id, place_id)
);

-- 5. Row level security
do $$ declare t text; begin
  foreach t in array array['stamps','stamp_photos','photo_reports','household_blocks','outing_prompts','saved_places'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['household_blocks','outing_prompts','saved_places'] loop
    execute format('drop policy if exists own_all on public.%I', t);
    execute format('create policy own_all on public.%I for all to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
drop policy if exists stamps_read on public.stamps;
create policy stamps_read on public.stamps for select to authenticated
  using (household_id = public.my_household() or (visible_from <= now() and public.sees_stamps(household_id)));
drop policy if exists stamps_add on public.stamps;
create policy stamps_add on public.stamps for insert to authenticated with check (household_id = public.my_household());
drop policy if exists stamps_del on public.stamps;
create policy stamps_del on public.stamps for delete to authenticated using (household_id = public.my_household());
grant select, delete on public.stamps to authenticated;
grant insert (household_id, created_by, source, ref, title, canton, boxes, been_on, approx) on public.stamps to authenticated;

drop policy if exists photos_read on public.stamp_photos;
create policy photos_read on public.stamp_photos for select to authenticated
  using (household_id = public.my_household() or (shared and not hidden and visible_from <= now() and public.sees_stamps(household_id)
         and exists (select 1 from public.stamps s where s.id = stamp_id and s.visible_from <= now())));
drop policy if exists photos_add on public.stamp_photos;
create policy photos_add on public.stamp_photos for insert to authenticated with check (household_id = public.my_household());
drop policy if exists photos_upd on public.stamp_photos;
create policy photos_upd on public.stamp_photos for update to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());
drop policy if exists photos_del on public.stamp_photos;
create policy photos_del on public.stamp_photos for delete to authenticated using (household_id = public.my_household());
grant select, delete on public.stamp_photos to authenticated;
grant insert (stamp_id, household_id, path, shared) on public.stamp_photos to authenticated;
grant update (stamp_id, household_id, path, shared) on public.stamp_photos to authenticated;   -- never "hidden"

-- 6. The number everyone else sees: only from 10 families up, never who
create or replace function public.been_counts(p_refs text[]) returns table(ref text, families int)
language sql stable security definer set search_path = public as $$
  select s.ref, count(distinct s.household_id)::int from stamps s
  where auth.uid() is not null and s.ref = any(p_refs[1:50]) and s.season = public.season_of((now() at time zone 'Europe/Zurich')::date)
  group by s.ref having count(distinct s.household_id) >= 10
$$;
revoke execute on function public.been_counts(text[]) from public, anon;
grant execute on function public.been_counts(text[]) to authenticated;

-- 7. Reporting hides the photo for everyone but its owner straight away, and lands in the admin inbox
create or replace function public.report_photo(p_photo uuid, p_reason text default '') returns void
language plpgsql security definer set search_path = public as $$
declare p stamp_photos;
begin
  select * into p from stamp_photos where id = p_photo and shared and visible_from <= now() and public.sees_stamps(household_id);
  if p.id is null then raise exception 'photo not found'; end if;
  if (select count(*) from photo_reports where by_household = public.my_household() and created_at > now() - interval '1 day') >= 20 then raise exception 'too many reports today'; end if;
  insert into photo_reports(photo_id, by_household, reason) values (p.id, public.my_household(), left(p_reason, 500));
  update stamp_photos set hidden = true where id = p.id;
  insert into messages(user_id, name, kind, body) values (auth.uid(), 'Photo report', 'bug', 'A shared photo was reported and is now hidden. Photo id: ' || p.id);
end $$;
revoke execute on function public.report_photo(uuid, text) from public, anon;
grant execute on function public.report_photo(uuid, text) to authenticated;
create or replace function public.admin_photo_decide(p_photo uuid, p_keep boolean) returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  perform public._admin();
  update photo_reports set handled = true where photo_id = p_photo;
  if p_keep then update stamp_photos set hidden = false where id = p_photo returning path into v; else delete from stamp_photos where id = p_photo returning path into v; end if;
  return v;   -- after a removal, the file with this path is deleted from the "postcards" bucket
end $$;
revoke execute on function public.admin_photo_decide(uuid, boolean) from public, anon;
grant execute on function public.admin_photo_decide(uuid, boolean) to authenticated;

-- 8. Private file store. Files are JPEGs drawn again on the phone, so they carry no place or time.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('postcards','postcards', false, 2097152, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];
drop policy if exists postcards_own_read on storage.objects;
create policy postcards_own_read on storage.objects for select to authenticated using (bucket_id = 'postcards' and (storage.foldername(name))[1] = public.my_household()::text);
drop policy if exists postcards_friend_read on storage.objects;
create policy postcards_friend_read on storage.objects for select to authenticated using (bucket_id = 'postcards' and exists (select 1 from public.stamp_photos p where p.path = name));
drop policy if exists postcards_add on storage.objects;
create policy postcards_add on storage.objects for insert to authenticated with check (bucket_id = 'postcards' and (storage.foldername(name))[1] = public.my_household()::text);
drop policy if exists postcards_del on storage.objects;
create policy postcards_del on storage.objects for delete to authenticated using (bucket_id = 'postcards' and (storage.foldername(name))[1] = public.my_household()::text);

-- 9. Activity log: two more kinds
create or replace function public.log_activity(p jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or jsonb_typeof(p) <> 'array' then return 0; end if;
  if (select count(*) from activity where user_id = auth.uid() and at > now() - interval '1 minute') > 120 then return 0; end if;
  insert into activity(user_id, household_id, kind, event_id, event_title, meta)
  select auth.uid(), public.my_household(), x->>'kind', left(x->>'event_id',200),
         (select left(data->>'title',200) from events where id = x->>'event_id'),
         case when jsonb_typeof(x->'meta')='object' and pg_column_size(x->'meta') < 1500 then x->'meta' else '{}'::jsonb end
  from (select value x from jsonb_array_elements(p) limit 50) s
  where x->>'kind' in ('app_open','sign_in','sign_up','view','keen','unkeen','going','ungoing','hide','unhide',
                       'calendar','tickets','official','video','photos','map','share','invite','contact','install_help','search','filter','listen',
                       'when','calendar_connect','plan','plan_save','plan_share','plan_edit','story','newsletter','stamp','photo');
  get diagnostics n = row_count; return n;
end $$;
revoke execute on function public.log_activity(jsonb) from public, anon;
grant execute on function public.log_activity(jsonb) to authenticated;
