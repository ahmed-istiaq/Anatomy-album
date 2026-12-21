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
