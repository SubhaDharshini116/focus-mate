-- =============================================================================
-- Focus Mate — Initial PostgreSQL Schema, Business Rule Triggers & RLS
-- Target: Supabase PostgreSQL
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Profiles table (1-to-1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Automatically create a profile row when a new user registers in Supabase Auth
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
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 3. Goals table
-- -----------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  target_date date,
  color text not null default 'purple' check (color in ('purple', 'teal', 'green')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_goals_user_id on public.goals(user_id);

drop trigger if exists trg_goals_updated_at on public.goals;
create trigger trg_goals_updated_at
  before update on public.goals
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Tasks table (deleting a goal sets goal_id = null, preserving tasks)
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  status text not null default 'To-Do' check (status in ('To-Do', 'In Progress', 'Completed')),
  due_date date,
  goal_id uuid references public.goals(id) on delete set null,
  is_top_focus boolean not null default false,
  estimated_minutes integer not null default 30 check (estimated_minutes > 0 and estimated_minutes <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_id on public.tasks(user_id);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_goal_id on public.tasks(goal_id);

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Goal Milestones table
-- -----------------------------------------------------------------------------
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_goal_milestones_goal_id on public.goal_milestones(goal_id);
create index if not exists idx_goal_milestones_user_id on public.goal_milestones(user_id);

-- -----------------------------------------------------------------------------
-- 6. Focus Sessions table
-- -----------------------------------------------------------------------------
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  task_title text not null default 'Deep Focus Session',
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 360),
  session_type text not null default 'focus' check (session_type in ('focus', 'starter_sprint')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress', 'paused', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_focus_sessions_user_created on public.focus_sessions(user_id, created_at desc);
create index if not exists idx_focus_sessions_task_id on public.focus_sessions(task_id);

-- -----------------------------------------------------------------------------
-- 7. Distractions table
-- -----------------------------------------------------------------------------
create table if not exists public.distractions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  focus_session_id uuid references public.focus_sessions(id) on delete set null,
  category text not null default 'other' check (category in ('phone', 'chat', 'tabs', 'other')),
  reason text not null check (char_length(trim(reason)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_distractions_user_created on public.distractions(user_id, created_at desc);
create index if not exists idx_distractions_session_id on public.distractions(focus_session_id);

-- -----------------------------------------------------------------------------
-- 8. Daily Stats table
-- -----------------------------------------------------------------------------
create table if not exists public.daily_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stat_date date not null,
  focus_minutes integer not null default 0 check (focus_minutes >= 0),
  completed_tasks integer not null default 0 check (completed_tasks >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_daily_stats_user_date unique (user_id, stat_date)
);

create index if not exists idx_daily_stats_user_date on public.daily_stats(user_id, stat_date desc);

drop trigger if exists trg_daily_stats_updated_at on public.daily_stats;
create trigger trg_daily_stats_updated_at
  before update on public.daily_stats
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. Daily Plans table (Max 5 tasks/day & Max 3 Top Focus/day)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  task_id uuid not null references public.tasks(id) on delete cascade,
  is_top_three boolean not null default false,
  time_slot text,
  created_at timestamptz not null default now(),
  constraint uq_daily_plans_user_date_task unique (user_id, plan_date, task_id)
);

create index if not exists idx_daily_plans_user_date on public.daily_plans(user_id, plan_date);

create or replace function public.enforce_daily_plan_limits()
returns trigger
language plpgsql
as $$
declare
  plan_count integer;
  top3_count integer;
begin
  if tg_op = 'INSERT' then
    select count(*) into plan_count
    from public.daily_plans
    where user_id = new.user_id
      and plan_date = new.plan_date;

    if plan_count >= 5 then
      raise exception 'Daily Planner allows a maximum of 5 planned tasks per day.';
    end if;
  end if;

  if new.is_top_three = true then
    select count(*) into top3_count
    from public.daily_plans
    where user_id = new.user_id
      and plan_date = new.plan_date
      and is_top_three = true
      and (tg_op = 'INSERT' or id <> new.id);

    if top3_count >= 3 then
      raise exception 'Top 3 Focus allows a maximum of 3 tasks per day.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_daily_plans_limits on public.daily_plans;
create trigger trg_daily_plans_limits
  before insert or update on public.daily_plans
  for each row
  execute function public.enforce_daily_plan_limits();

-- =============================================================================
-- 10. Row Level Security (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.tasks enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.distractions enable row level security;
alter table public.daily_stats enable row level security;
alter table public.daily_plans enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- Goals policies
drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Tasks policies
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      goal_id is null
      or exists (
        select 1 from public.goals g
        where g.id = goal_id and g.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      goal_id is null
      or exists (
        select 1 from public.goals g
        where g.id = goal_id and g.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Goal Milestones policies
drop policy if exists "goal_milestones_select_own" on public.goal_milestones;
create policy "goal_milestones_select_own" on public.goal_milestones
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "goal_milestones_insert_own" on public.goal_milestones;
create policy "goal_milestones_insert_own" on public.goal_milestones
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
    )
  );

drop policy if exists "goal_milestones_update_own" on public.goal_milestones;
create policy "goal_milestones_update_own" on public.goal_milestones
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "goal_milestones_delete_own" on public.goal_milestones;
create policy "goal_milestones_delete_own" on public.goal_milestones
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Focus Sessions policies
drop policy if exists "focus_sessions_select_own" on public.focus_sessions;
create policy "focus_sessions_select_own" on public.focus_sessions
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "focus_sessions_insert_own" on public.focus_sessions;
create policy "focus_sessions_insert_own" on public.focus_sessions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "focus_sessions_update_own" on public.focus_sessions;
create policy "focus_sessions_update_own" on public.focus_sessions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "focus_sessions_delete_own" on public.focus_sessions;
create policy "focus_sessions_delete_own" on public.focus_sessions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Distractions policies
drop policy if exists "distractions_select_own" on public.distractions;
create policy "distractions_select_own" on public.distractions
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "distractions_insert_own" on public.distractions;
create policy "distractions_insert_own" on public.distractions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "distractions_update_own" on public.distractions;
create policy "distractions_update_own" on public.distractions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "distractions_delete_own" on public.distractions;
create policy "distractions_delete_own" on public.distractions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Daily Stats policies
drop policy if exists "daily_stats_select_own" on public.daily_stats;
create policy "daily_stats_select_own" on public.daily_stats
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "daily_stats_insert_own" on public.daily_stats;
create policy "daily_stats_insert_own" on public.daily_stats
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "daily_stats_update_own" on public.daily_stats;
create policy "daily_stats_update_own" on public.daily_stats
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "daily_stats_delete_own" on public.daily_stats;
create policy "daily_stats_delete_own" on public.daily_stats
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Daily Plans policies
drop policy if exists "daily_plans_select_own" on public.daily_plans;
create policy "daily_plans_select_own" on public.daily_plans
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "daily_plans_insert_own" on public.daily_plans;
create policy "daily_plans_insert_own" on public.daily_plans
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.user_id = (select auth.uid())
    )
  );

drop policy if exists "daily_plans_update_own" on public.daily_plans;
create policy "daily_plans_update_own" on public.daily_plans
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "daily_plans_delete_own" on public.daily_plans;
create policy "daily_plans_delete_own" on public.daily_plans
  for delete to authenticated
  using ((select auth.uid()) = user_id);
