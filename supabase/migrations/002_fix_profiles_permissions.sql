-- =============================================================================
-- Focus Mate — Fix "permission denied for table profiles"
-- Ensures proper schema/table GRANTs, RLS policies using auth.uid(),
-- and a safe SECURITY DEFINER signup trigger with fixed search_path.
-- =============================================================================

-- 1. Ensure profiles table and expected columns exist without touching other tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists full_name text not null default '',
  add column if not exists email text not null default '',
  add column if not exists avatar_url text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- 2. Grant schema usage and least-privilege table permissions
-- (PostgreSQL checks GRANT privileges before evaluating RLS policies)
grant usage on schema public to authenticated, service_role;

revoke all on table public.profiles from public, anon;
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- 3. Ensure Row Level Security is enabled on profiles
alter table public.profiles enable row level security;

-- 4. Recreate clean ownership-enforced RLS policies using auth.uid()
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Keep DELETE restricted (profiles are removed automatically via ON DELETE CASCADE from auth.users)
drop policy if exists "profiles_delete_own" on public.profiles;

-- 5. Safe SECURITY DEFINER signup trigger function with fixed search_path
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        email = coalesce(nullif(excluded.email, ''), public.profiles.email),
        updated_at = now();

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 6. Backfill profiles for any already-registered auth.users missing a profile row
insert into public.profiles (id, full_name, email, avatar_url)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(u.email, ''), '@', 1)
  ),
  coalesce(u.email, ''),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;
