-- FocusOrbit roles and curated study prompts. Safe to rerun in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  callsign text,
  role text not null default 'learner' check (role in ('learner', 'creator')),
  created_at timestamptz not null default now()
);

create or replace function public.create_focusorbit_profile()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, callsign, role)
  values (new.id, nullif(new.raw_user_meta_data ->> 'callsign', ''), 'learner')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists focusorbit_auth_user_created on auth.users;
create trigger focusorbit_auth_user_created after insert on auth.users
for each row execute procedure public.create_focusorbit_profile();

insert into public.profiles (id, callsign, role)
select id, nullif(raw_user_meta_data ->> 'callsign', ''), 'learner'
from auth.users
on conflict (id) do nothing;

create or replace function public.is_focusorbit_creator()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'creator'); $$;
revoke all on function public.is_focusorbit_creator() from public;
grant execute on function public.is_focusorbit_creator() to authenticated;

alter table public.profiles enable row level security;
drop policy if exists "profile owner reads own profile" on public.profiles;
create policy "profile owner reads own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create table if not exists public.creator_missions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 80),
  description text not null check (char_length(trim(description)) between 1 and 240),
  planet_name text not null,
  is_published boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.creator_missions enable row level security;
drop policy if exists "learners read published creator missions" on public.creator_missions;
create policy "learners read published creator missions" on public.creator_missions
  for select to authenticated using (is_published or public.is_focusorbit_creator());
drop policy if exists "creator manages creator missions" on public.creator_missions;
create policy "creator manages creator missions" on public.creator_missions
  for all to authenticated
  using (public.is_focusorbit_creator())
  with check (public.is_focusorbit_creator() and created_by = auth.uid());
grant select, insert, update, delete on public.creator_missions to authenticated;

create table if not exists public.study_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  task text not null,
  planet_name text not null,
  duration integer not null check (duration > 0),
  completed_at timestamptz not null,
  study_location text,
  file_name text,
  file_size bigint,
  file_type text,
  created_at timestamptz not null default now()
);
create index if not exists study_sessions_user_completed_idx
  on public.study_sessions (user_id, completed_at desc);
alter table public.study_sessions enable row level security;
drop policy if exists "learners manage own study sessions" on public.study_sessions;
create policy "learners manage own study sessions" on public.study_sessions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.study_sessions to authenticated;

-- Creator role is never accepted from signup metadata or from the mobile app.
-- Promote the demo account only after creating it in Supabase Auth:
-- update public.profiles p set role = 'creator'
-- from auth.users u where p.id = u.id and lower(u.email) = 'creator@focusorbit.demo';
