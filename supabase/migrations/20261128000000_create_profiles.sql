-- =============================================================
-- Waylo: login profiles
-- Run this once in Supabase → SQL Editor → New query → Run
-- =============================================================

-- 1. The three roles used by the app
create type public.user_role as enum ('admin', 'parent', 'driver');

-- 2. One profile per login (auth.users holds email + password)
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  phone      text,
  role       public.user_role not null default 'parent',
  created_at timestamptz not null default now()
);

-- 3. Lock the table down with Row Level Security
alter table public.profiles enable row level security;

-- Helper: is the signed-in user an admin?
-- (security definer avoids an infinite loop inside the policy)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Users can read their own profile; admins can read everyone's
create policy "Read own profile or admin reads all"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or public.is_admin());

-- Users can edit their own profile
create policy "Update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Only name and phone may be edited from the app — never the role.
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- 4. Create a profile automatically whenever someone signs up.
--    Sign-up may ask for 'parent' or 'driver'. Anything else
--    (including 'admin') becomes 'parent'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested text := lower(coalesce(new.raw_user_meta_data ->> 'role', 'parent'));
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone',
    case when requested = 'driver'
      then 'driver'::public.user_role
      else 'parent'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
