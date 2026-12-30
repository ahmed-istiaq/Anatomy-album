-- ANATOMY ALBUM backend. Paste this whole file into Supabase Dashboard > SQL Editor and run it.
-- It is safe to run more than once.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  icon text not null default 'heart',
  accent text not null default '#4cd7f6' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  sort_order int not null default 0
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  category_id uuid not null references public.categories(id) on delete restrict,
  region text not null check (region in ('Thorax','Abdomen','Pelvis and Perineum','Upper Limb','Lower Limb','Head and Neck','Neuroanatomy')),
  subcategory text not null default '',
  description text not null default '',
  structures text[] not null default '{}',
  clinical_note text not null default '',
  duration_seconds int not null default 0 check (duration_seconds >= 0),
  thumbnail_url text,
  display_order int not null default 0,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  views bigint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists videos_category_idx on public.videos(category_id);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create or replace function public.increment_views(video_id uuid) returns void
language sql security definer set search_path = ''
as $$ update public.videos set views = views + 1 where id = video_id and is_published $$;

revoke all on function public.is_admin(), public.increment_views(uuid) from public;
grant execute on function public.is_admin(), public.increment_views(uuid) to anon, authenticated;

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.videos enable row level security;

revoke all on public.admins, public.categories, public.videos from anon, authenticated;
grant select on public.categories, public.videos to anon, authenticated;
grant insert, update, delete on public.categories, public.videos to authenticated;
-- Clients have no access to the admins table; admins are added from the SQL Editor only.

drop policy if exists "read categories" on public.categories;
create policy "read categories" on public.categories for select using (true);
drop policy if exists "admin writes categories" on public.categories;
create policy "admin writes categories" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read videos" on public.videos;
create policy "read videos" on public.videos for select using (is_published or public.is_admin());
drop policy if exists "admin writes videos" on public.videos;
create policy "admin writes videos" on public.videos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('thumbnails', 'thumbnails', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "admin manages thumbnails" on storage.objects;
create policy "admin manages thumbnails" on storage.objects for all to authenticated
  using (bucket_id = 'thumbnails' and public.is_admin())
  with check (bucket_id = 'thumbnails' and public.is_admin());

insert into public.categories (slug, name, description, icon, accent, sort_order) values
  ('viscera-demonstration', 'Viscera Demonstration', 'Isolated organ prosections highlighting vascular supply and visceral topography.', 'heart', '#4fdbc8', 1),
  ('cadaver-dissection', 'Cadaver Dissection', 'Step-by-step regional dissections preserving fascial planes and neurovascular bundles.', 'scalpel', '#4cd7f6', 2)
on conflict (slug) do nothing;

-- TO CREATE AN ADMIN: add the account under Authentication > Users > Add user, then run this with their email:
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';

-- Flashcards: a list of { image, title, text } shown under the video player.
alter table public.videos add column if not exists cards jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.videos add constraint videos_cards_is_array check (jsonb_typeof(cards) = 'array');
exception when duplicate_object then null; end $$;


-- Credit line shown under each video (who dissected, filmed or edited it).
alter table public.videos add column if not exists credit text not null default '' check (char_length(credit) <= 500);

-- "Watch this next" prompts: at a given second of a video, suggest another video. [{ "at": 95, "id": "<video id>", "note": "optional" }]
alter table public.videos add column if not exists suggestions jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.videos add constraint videos_suggestions_is_array check (jsonb_typeof(suggestions) = 'array');
exception when duplicate_object then null; end $$;


-- ===== Likes: one like per member per video =====
create table if not exists public.video_likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
alter table public.video_likes enable row level security;
revoke all on public.video_likes from anon, authenticated;
grant select on public.video_likes to authenticated;
drop policy if exists "own likes read" on public.video_likes;
create policy "own likes read" on public.video_likes for select to authenticated using (user_id = auth.uid());
-- Likes are added and removed only through av_set_like(); the total comes from av_like_info().
create or replace function public.av_like_info(vid uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('n', (select count(*) from public.video_likes where video_id = vid),
    'mine', exists (select 1 from public.video_likes where video_id = vid and user_id = auth.uid()));
$$;
create or replace function public.av_set_like(vid uuid, on_off boolean) returns json
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if not exists (select 1 from public.videos where id = vid and is_published) then raise exception 'Video not found.'; end if;
  if on_off then insert into public.video_likes (user_id, video_id) values (auth.uid(), vid) on conflict do nothing;
  else delete from public.video_likes where user_id = auth.uid() and video_id = vid; end if;
  return public.av_like_info(vid);
end $$;
revoke all on function public.av_like_info(uuid), public.av_set_like(uuid, boolean) from public;
grant execute on function public.av_like_info(uuid), public.av_set_like(uuid, boolean) to authenticated;


-- ===== Alerts: browser/phone push notifications when a new video is published =====
alter table public.videos add column if not exists notified_at timestamptz;
create table if not exists public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) between 20 and 1000),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 20 and 200),
  auth text not null check (char_length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
-- No policies: devices are added and removed only through the two functions below. The Edge Function reads them with the service role.
create or replace function public.av_save_push(ep text, p256 text, au text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values (ep, auth.uid(), p256, au)
    on conflict (endpoint) do update set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
create or replace function public.av_remove_push(ep text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subscriptions where endpoint = ep and user_id = auth.uid();
end $$;
create or replace function public.av_push_count() returns int
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return (select count(*) from public.push_subscriptions);
end $$;
revoke all on function public.av_save_push(text, text, text), public.av_remove_push(text), public.av_push_count() from public;
grant execute on function public.av_save_push(text, text, text), public.av_remove_push(text), public.av_push_count() to authenticated;


-- ===== Accounts: member profiles (Google or email sign-up) =====
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role text not null default '' check (char_length(role) <= 40),
  institution text not null default '' check (char_length(institution) <= 160),
  study_year text not null default '' check (char_length(study_year) <= 40),
  country text not null default '' check (char_length(country) <= 80),
  interests text[] not null default '{}',
  avatar_url text not null default '',
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "own profile read" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);


-- ===== Block temporary / unsupported emails at sign-up (database side) =====
create or replace function public.av_email_allowed(addr text) returns boolean
language plpgsql immutable as $$
declare d text := lower(split_part(addr, '@', 2)); l text := lower(split_part(addr, '@', 1));
begin
  if d = '' or l = '' then return false; end if;
  if d = any (array['mailinator.com','guerrillamail.com','guerrillamail.net','10minutemail.com','10minutemail.net','tempmail.com','temp-mail.org','temp-mail.io','tempmail.net','tempmailo.com','throwaway.email','trashmail.com','yopmail.com','yopmail.fr','getnada.com','nada.email','maildrop.cc','dispostable.com','sharklasers.com','grr.la','fakeinbox.com','mailnesia.com','mintemail.com','moakt.com','emailondeck.com','burnermail.io','mohmal.com','tmail.ws','tmpmail.org','tmpmail.net','discard.email','spamgok.com','mytemp.email','mail.tm','inboxkitten.com','anonbox.net','fakemail.net','emailfake.com','e4ward.com','mailcatch.com','harakirimail.com','tempr.email']) then return false; end if;
  if d in ('gmail.com','googlemail.com') and position('+' in l) > 0 then return false; end if;
  if d = any (array['gmail.com','googlemail.com','outlook.com','hotmail.com','live.com','msn.com','yahoo.com','ymail.com','rocketmail.com','icloud.com','me.com','mac.com','proton.me','protonmail.com','pm.me','aol.com','zoho.com','gmx.com','mail.com']) then return true; end if;
  return d ~ '\.(edu|ac)(\.[a-z]{2})?$' or d ~ '\.edu\.[a-z]{2}$';
end $$;

create or replace function public.av_check_signup_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and not public.av_email_allowed(new.email) then
    raise exception 'This email address is not allowed.';
  end if;
  return new;
end $$;

drop trigger if exists av_check_signup_email on auth.users;
create trigger av_check_signup_email before insert on auth.users
  for each row execute function public.av_check_signup_email();


-- ===== Profile pictures =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "own avatar read" on storage.objects;
drop policy if exists "own avatar insert" on storage.objects;
drop policy if exists "own avatar update" on storage.objects;
drop policy if exists "own avatar delete" on storage.objects;
create policy "own avatar read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own avatar insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own avatar update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);


-- ===== After sign-up members can change only their year and picture =====
create or replace function public.av_lock_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.completed and not public.is_admin() then
    new.id := old.id;
    new.full_name := old.full_name;
    new.role := old.role;
    new.institution := old.institution;
    new.country := old.country;
    new.completed := true;
  end if;
  return new;
end $$;
drop trigger if exists av_lock_profile on public.profiles;
create trigger av_lock_profile before update on public.profiles
  for each row execute function public.av_lock_profile();


-- ===== Free trial, paid access (bKash) and admin grants =====
-- New members get 3 free days. Existing members get 3 days from the day this SQL is run.
alter table public.profiles add column if not exists trial_ends_at timestamptz default (now() + interval '3 days');
alter table public.profiles add column if not exists access_until timestamptz;
alter table public.profiles add column if not exists unlimited boolean not null default false;
update public.profiles set trial_ends_at = now() + interval '3 days' where trial_ends_at is null;

-- Members must never be able to give themselves access. Only admins (or the SQL editor) can change these columns.
create or replace function public.av_protect_access() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.trial_ends_at := now() + interval '3 days';
      new.access_until := null;
      new.unlimited := false;
    else
      new.trial_ends_at := old.trial_ends_at;
      new.access_until := old.access_until;
      new.unlimited := old.unlimited;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists av_protect_access on public.profiles;
create trigger av_protect_access before insert or update on public.profiles
  for each row execute function public.av_protect_access();

-- ===== Free mode: the admin can switch the whole trial/payment system off. While it is on, every signed-in person has full access =====
create table if not exists public.app_settings (
  key text primary key check (key ~ '^[a-z_]{1,40}$'),
  value jsonb not null default 'false'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
drop policy if exists "settings are readable" on public.app_settings;
create policy "settings are readable" on public.app_settings for select using (true);
-- No write policy: the switch is changed only through av_admin_set_free() below.
insert into public.app_settings (key, value) values ('free_mode', 'false'::jsonb) on conflict (key) do nothing;

create or replace function public.av_free_mode() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value)::text = 'true' from public.app_settings where key = 'free_mode'), false);
$$;

create or replace function public.av_admin_set_free(enable boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  insert into public.app_settings (key, value, updated_at) values ('free_mode', to_jsonb(enable), now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
revoke all on function public.av_free_mode(), public.av_admin_set_free(boolean) from public;
grant execute on function public.av_free_mode() to anon, authenticated;
grant execute on function public.av_admin_set_free(boolean) to authenticated;

-- Does the signed-in person have access right now? (admins always do)
create or replace function public.av_has_access() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or (auth.uid() is not null and public.av_free_mode()) or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.unlimited or p.trial_ends_at > now() or p.access_until > now()));
$$;

-- Videos can only be read by people with access (this is the real lock, the website cannot skip it).
drop policy if exists "read videos" on public.videos;
create policy "read videos" on public.videos for select
  using ((is_published and public.av_has_access()) or public.is_admin());

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trx_id text not null check (trx_id ~ '^[A-Za-z0-9]{6,20}$'),
  sender text not null default '' check (char_length(sender) <= 20),
  amount int not null default 39,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create unique index if not exists payments_trx_unique on public.payments (upper(trx_id));
create index if not exists payments_user on public.payments (user_id, created_at desc);
alter table public.payments enable row level security;
drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments for select using (user_id = auth.uid() or public.is_admin());
-- No insert/update policy: payments are created and reviewed only through the functions below.

create or replace function public.av_my_access() returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.profiles; adm boolean := public.is_admin(); pend public.payments; rej public.payments; st text;
begin
  select * into p from public.profiles where id = auth.uid();
  select * into pend from public.payments where user_id = auth.uid() and status = 'pending' order by created_at desc limit 1;
  select * into rej from public.payments where user_id = auth.uid() and status = 'rejected' order by reviewed_at desc nulls last limit 1;
  if adm then st := 'admin';
  elsif public.av_free_mode() then st := 'free';
  elsif p.id is null then st := 'expired';
  elsif p.unlimited then st := 'unlimited';
  elsif p.access_until > now() then st := 'paid';
  elsif p.trial_ends_at > now() then st := 'trial';
  else st := 'expired'; end if;
  return json_build_object(
    'status', st,
    'until', case st when 'paid' then p.access_until when 'trial' then p.trial_ends_at end,
    'access_until', p.access_until, 'trial_ends_at', p.trial_ends_at,
    'pending_trx', pend.trx_id,
    'rejected_note', case when pend.id is null and rej.id is not null and rej.reviewed_at > coalesce(p.access_until, 'epoch') then coalesce(nullif(rej.note, ''), 'We could not match that payment.') end,
    'server_time', now());
end $$;

create or replace function public.av_submit_payment(trx text, sender_number text default '') returns json
language plpgsql security definer set search_path = public as $$
declare t text := upper(regexp_replace(coalesce(trx, ''), '\s', '', 'g')); s text := regexp_replace(coalesce(sender_number, ''), '[^0-9+]', '', 'g');
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if t !~ '^[A-Z0-9]{6,20}$' then raise exception 'That does not look like a bKash Transaction ID. It has letters and numbers only, for example 9A1B2C3D4E.'; end if;
  if exists (select 1 from public.payments where user_id = auth.uid() and status = 'pending') then raise exception 'You already sent a Transaction ID. Please wait for it to be checked.'; end if;
  if (select count(*) from public.payments where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then raise exception 'Too many tries today. Please try again tomorrow.'; end if;
  begin
    insert into public.payments (user_id, trx_id, sender) values (auth.uid(), t, left(s, 20));
  exception when unique_violation then
    raise exception 'This Transaction ID has already been used. Check it and try again.';
  end;
  return public.av_my_access();
end $$;

-- ----- Admin functions (all check is_admin) -----
create or replace function public.av_admin_payments() returns table (
  id uuid, user_id uuid, trx_id text, sender text, amount int, status text, note text, created_at timestamptz, reviewed_at timestamptz, full_name text, email text, institution text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query select pm.id, pm.user_id, pm.trx_id, pm.sender, pm.amount, pm.status, pm.note, pm.created_at, pm.reviewed_at,
    coalesce(pr.full_name, ''), coalesce(u.email::text, ''), coalesce(pr.institution, '')
    from public.payments pm left join public.profiles pr on pr.id = pm.user_id left join auth.users u on u.id = pm.user_id
    order by (pm.status = 'pending') desc, pm.created_at desc limit 500;
end $$;

create or replace function public.av_admin_members() returns table (
  id uuid, full_name text, email text, role text, institution text, study_year text, created_at timestamptz,
  trial_ends_at timestamptz, access_until timestamptz, unlimited boolean, status text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query select pr.id, pr.full_name, coalesce(u.email::text, ''), pr.role, pr.institution, pr.study_year, pr.created_at,
    pr.trial_ends_at, pr.access_until, pr.unlimited,
    case when pr.unlimited then 'unlimited' when pr.access_until > now() then 'paid' when pr.trial_ends_at > now() then 'trial' else 'expired' end
    from public.profiles pr left join auth.users u on u.id = pr.id order by pr.created_at desc limit 2000;
end $$;

create or replace function public.av_admin_approve(pid uuid, days int default 30) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.payments set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid()
    where id = pid and status = 'pending' returning user_id into uid;
  if uid is null then raise exception 'This payment was already reviewed.'; end if;
  update public.profiles set access_until = greatest(now(), coalesce(access_until, now())) + make_interval(days => greatest(days, 1)) where id = uid;
end $$;

create or replace function public.av_admin_reject(pid uuid, why text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.payments set status = 'rejected', note = left(coalesce(why, ''), 200), reviewed_at = now(), reviewed_by = auth.uid()
    where id = pid and status = 'pending';
  if not found then raise exception 'This payment was already reviewed.'; end if;
end $$;

-- days > 0 adds days; unlimited = true gives lifetime access.
create or replace function public.av_admin_grant(uid uuid, days int default 0, make_unlimited boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if make_unlimited then
    update public.profiles set unlimited = true where id = uid;
  elsif days > 0 then
    update public.profiles set access_until = greatest(now(), coalesce(access_until, now())) + make_interval(days => days) where id = uid;
  end if;
  if not found then raise exception 'Member not found.'; end if;
end $$;

create or replace function public.av_admin_revoke(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.profiles set unlimited = false, access_until = null, trial_ends_at = now() where id = uid;
  if not found then raise exception 'Member not found.'; end if;
end $$;

revoke all on function public.av_has_access(), public.av_my_access(), public.av_submit_payment(text, text),
  public.av_admin_payments(), public.av_admin_members(), public.av_admin_approve(uuid, int), public.av_admin_reject(uuid, text),
  public.av_admin_grant(uuid, int, boolean), public.av_admin_revoke(uuid) from public;
grant execute on function public.av_has_access() to anon, authenticated;
grant execute on function public.av_my_access(), public.av_submit_payment(text, text),
  public.av_admin_payments(), public.av_admin_members(), public.av_admin_approve(uuid, int), public.av_admin_reject(uuid, text),
  public.av_admin_grant(uuid, int, boolean), public.av_admin_revoke(uuid) to authenticated;


-- ===== Manuals (VisceraX): files in a private bucket, details in a table. Only members with access can read them =====
create table if not exists public.manuals (
  id text primary key check (id ~ '^[A-Za-z0-9-]{3,60}$'),
  title text not null check (char_length(title) between 1 and 200),
  subtitle text not null default '',
  description text not null default '',
  topics text[] not null default '{}',
  pages int not null default 1 check (pages between 1 and 400),
  author text not null default '',
  thanks text[] not null default '{}',
  credit text not null default '',
  brand text not null default '',
  headline text not null default '',
  tagline text not null default '',
  highlights jsonb not null default '[]'::jsonb check (jsonb_typeof(highlights) = 'array'),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.manuals enable row level security;
revoke all on public.manuals from anon, authenticated;
grant select on public.manuals to authenticated;
grant insert, update, delete on public.manuals to authenticated;
drop policy if exists "members read manuals" on public.manuals;
create policy "members read manuals" on public.manuals for select to authenticated
  using ((is_published and public.av_has_access()) or public.is_admin());
drop policy if exists "admin writes manuals" on public.manuals;
create policy "admin writes manuals" on public.manuals for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Private bucket. Files are named <manual id>/cover.webp, <manual id>/p01.webp ... and <manual id>/guide.pdf
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('manuals', 'manuals', false, 31457280, array['image/webp','image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;
-- The full guide is for paid members only. People on the free trial read the demo that lives on GitHub.
create or replace function public.av_has_premium() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or (auth.uid() is not null and public.av_free_mode()) or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.unlimited or p.access_until > now()));
$$;
revoke all on function public.av_has_premium() from public;
grant execute on function public.av_has_premium() to authenticated;
drop policy if exists "members read manual files" on storage.objects;
drop policy if exists "premium members read manual files" on storage.objects;
create policy "premium members read manual files" on storage.objects for select to authenticated
  using (bucket_id = 'manuals' and public.av_has_premium());
drop policy if exists "admin manages manual files" on storage.objects;
create policy "admin manages manual files" on storage.objects for all to authenticated
  using (bucket_id = 'manuals' and public.is_admin())
  with check (bucket_id = 'manuals' and public.is_admin());

-- The VisceraX details (the page images and PDF are uploaded from Admin > Manuals).
insert into public.manuals (id, title, subtitle, description, topics, pages, author, thanks, credit, brand, headline, tagline, highlights, sort_order) values (
  'visceraX-part-1', 'VisceraX Part 1: Abdomen Edition', 'Anatomical positions of viscera', 'How to hold and orient each abdominal and pelvic specimen for spotting exams. Real specimen photos with labels and hand-written tricks for the stomach, spleen, liver, intestines, kidney, bladder, reproductive organs, bony pelvis and the abdominal X-ray.', array['Stomach','Spleen','Liver','Intestines','Kidney','Pelvis','X-ray']::text[], 11,
  'Md. Istiaq Ahmed Mridul', array['Rasel Ahmed Jibon','Adnan Ahmed','Mehedi Hasan']::text[], 'By Md. Istiaq Ahmed Mridul. Special thanks to Rasel Ahmed Jibon, Adnan Ahmed and Mehedi Hasan.', 'VisceraX', 'Hold every specimen the right way.', 'A spotting guide with real specimen photos.',
  '[{"page": 2, "label": "Stomach, duodenum and pancreas"}, {"page": 3, "label": "Spleen and liver"}, {"page": 4, "label": "Liver surfaces and peritoneum"}, {"page": 5, "label": "Jejunum, ileum and large gut"}, {"page": 6, "label": "Kidney"}, {"page": 7, "label": "Bladder, prostate and testes"}, {"page": 8, "label": "Uterus and vagina"}, {"page": 9, "label": "Bony pelvis"}, {"page": 10, "label": "Abdominal X-ray"}]'::jsonb, 1)
on conflict (id) do nothing;


-- ===== Library uploads: which member added which book in the Lamplight Library =====
create table if not exists public.library_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  kind text not null default 'pdf' check (char_length(kind) <= 20),
  pages int not null default 0 check (pages >= 0),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  drive_url text not null default '' check (char_length(drive_url) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists library_uploads_user_idx on public.library_uploads (user_id, created_at desc);
alter table public.library_uploads enable row level security;
revoke all on public.library_uploads from anon, authenticated;
grant select, insert on public.library_uploads to authenticated;
drop policy if exists "own uploads read" on public.library_uploads;
drop policy if exists "own uploads insert" on public.library_uploads;
create policy "own uploads read" on public.library_uploads for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "own uploads insert" on public.library_uploads for insert to authenticated with check (user_id = auth.uid());


-- ===== Messages: admin -> member, and member -> admin feedback. One thread per member =====
create table if not exists public.av_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,   -- the member this thread belongs to
  from_admin boolean not null default false,
  kind text not null default 'message' check (kind in ('message', 'feedback')),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists av_messages_user_idx on public.av_messages (user_id, created_at);
alter table public.av_messages enable row level security;
revoke all on public.av_messages from anon, authenticated;
grant select, insert on public.av_messages to authenticated;
drop policy if exists "thread read" on public.av_messages;
drop policy if exists "thread insert" on public.av_messages;
create policy "thread read" on public.av_messages for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "thread insert" on public.av_messages for insert to authenticated
  with check ((user_id = auth.uid() and not from_admin) or (public.is_admin() and from_admin));

-- A member can send at most 20 messages an hour.
create or replace function public.av_message_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.from_admin and (select count(*) from public.av_messages where user_id = new.user_id and not from_admin and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'You are sending too fast. Please try again later.';
  end if;
  return new;
end $$;
drop trigger if exists av_message_limit on public.av_messages;
create trigger av_message_limit before insert on public.av_messages for each row execute function public.av_message_limit();

-- uid = a member id (admin reads that member's messages as read). Without uid: the signed-in person marks messages sent to them as read.
create or replace function public.av_mark_read(uid uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if uid is not null and public.is_admin() then
    update public.av_messages set read_at = now() where user_id = uid and not from_admin and read_at is null;
  else
    update public.av_messages set read_at = now() where user_id = auth.uid() and from_admin and read_at is null;
  end if;
end $$;

-- mine = unread messages from the admin to me. inbox = unread member messages (admins only, else 0).
create or replace function public.av_unread() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return '{"mine":0,"inbox":0}'::jsonb; end if;
  return jsonb_build_object(
    'mine', (select count(*) from public.av_messages where user_id = auth.uid() and from_admin and read_at is null),
    'inbox', case when public.is_admin() then (select count(*) from public.av_messages where not from_admin and read_at is null) else 0 end);
end $$;

create or replace function public.av_admin_threads() returns table (
  user_id uuid, full_name text, email text, avatar_url text, last_body text, last_at timestamptz, last_from_admin boolean, unread bigint, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query
    select m.user_id, coalesce(p.full_name, ''), coalesce(u.email::text, ''), coalesce(p.avatar_url, ''),
      (array_agg(m.body order by m.created_at desc))[1], max(m.created_at), (array_agg(m.from_admin order by m.created_at desc))[1],
      count(*) filter (where not m.from_admin and m.read_at is null), count(*)
    from public.av_messages m left join public.profiles p on p.id = m.user_id left join auth.users u on u.id = m.user_id
    group by m.user_id, p.full_name, u.email, p.avatar_url order by max(m.created_at) desc limit 500;
end $$;


-- ===== Admin: full member list with picture, details and counts, and editing any member =====
drop function if exists public.av_admin_members();
create function public.av_admin_members() returns table (
  id uuid, full_name text, email text, role text, institution text, study_year text, created_at timestamptz,
  trial_ends_at timestamptz, access_until timestamptz, unlimited boolean, status text,
  country text, interests text[], avatar_url text, completed boolean, updated_at timestamptz, uploads bigint, unread bigint, is_admin boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query select pr.id, pr.full_name, coalesce(u.email::text, ''), pr.role, pr.institution, pr.study_year, pr.created_at,
    pr.trial_ends_at, pr.access_until, pr.unlimited,
    case when pr.unlimited then 'unlimited' when pr.access_until > now() then 'paid' when pr.trial_ends_at > now() then 'trial' else 'expired' end,
    pr.country, pr.interests, pr.avatar_url, pr.completed, pr.updated_at,
    (select count(*) from public.library_uploads lu where lu.user_id = pr.id),
    (select count(*) from public.av_messages mm where mm.user_id = pr.id and not mm.from_admin and mm.read_at is null),
    exists (select 1 from public.admins a where a.user_id = pr.id)
    from public.profiles pr left join auth.users u on u.id = pr.id order by pr.created_at desc limit 2000;
end $$;

-- patch keys (all optional): full_name, role, institution, study_year, country, interests (array), avatar_url, completed, trial_ends_at, access_until, unlimited
create or replace function public.av_admin_update_member(uid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.profiles set
    full_name = case when patch ? 'full_name' then left(coalesce(patch->>'full_name', ''), 120) else full_name end,
    role = case when patch ? 'role' then left(coalesce(patch->>'role', ''), 40) else role end,
    institution = case when patch ? 'institution' then left(coalesce(patch->>'institution', ''), 160) else institution end,
    study_year = case when patch ? 'study_year' then left(coalesce(patch->>'study_year', ''), 40) else study_year end,
    country = case when patch ? 'country' then left(coalesce(patch->>'country', ''), 80) else country end,
    interests = case when patch ? 'interests' and jsonb_typeof(patch->'interests') = 'array' then array(select left(x, 60) from jsonb_array_elements_text(patch->'interests') x limit 30) else interests end,
    avatar_url = case when patch ? 'avatar_url' then left(coalesce(patch->>'avatar_url', ''), 500) else avatar_url end,
    completed = case when patch ? 'completed' then coalesce((patch->>'completed')::boolean, completed) else completed end,
    trial_ends_at = case when patch ? 'trial_ends_at' then (patch->>'trial_ends_at')::timestamptz else trial_ends_at end,
    access_until = case when patch ? 'access_until' then (patch->>'access_until')::timestamptz else access_until end,
    unlimited = case when patch ? 'unlimited' then coalesce((patch->>'unlimited')::boolean, unlimited) else unlimited end,
    updated_at = now()
  where id = uid;
  if not found then raise exception 'Member not found.'; end if;
end $$;

-- Which books a member added to the library.
create or replace function public.av_admin_uploads(uid uuid) returns setof public.library_uploads
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query select * from public.library_uploads where user_id = uid order by created_at desc limit 500;
end $$;

-- Admin removes a member's profile picture file (the picture lives in the public "avatars" bucket).
drop policy if exists "admin avatar delete" on storage.objects;
create policy "admin avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.is_admin());

revoke all on function public.av_message_limit(), public.av_mark_read(uuid), public.av_unread(), public.av_admin_threads(),
  public.av_admin_members(), public.av_admin_update_member(uuid, jsonb), public.av_admin_uploads(uuid) from public;
grant execute on function public.av_mark_read(uuid), public.av_unread(), public.av_admin_threads(),
  public.av_admin_members(), public.av_admin_update_member(uuid, jsonb), public.av_admin_uploads(uuid) to authenticated;
