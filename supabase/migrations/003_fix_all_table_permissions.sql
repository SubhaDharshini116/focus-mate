-- =============================================================================
-- Focus Mate — Grant Least-Privilege Schema & Table Permissions for All Tables
-- Preserves Row Level Security (RLS) and existing auth.uid() ownership policies.
-- =============================================================================

-- 1. Ensure authenticated and service_role can access the public schema
grant usage on schema public to authenticated, service_role;

-- 2. Revoke direct table access from public and anon across all application tables
revoke all on table
  public.profiles,
  public.goals,
  public.tasks,
  public.goal_milestones,
  public.focus_sessions,
  public.distractions,
  public.daily_stats,
  public.daily_plans
from public, anon;

-- 3. Grant only the required operations per table to the authenticated role
-- profiles: read, insert, update (deleted via ON DELETE CASCADE from auth.users)
grant select, insert, update on table public.profiles to authenticated;

-- goals: full CRUD
grant select, insert, update, delete on table public.goals to authenticated;

-- tasks: full CRUD
grant select, insert, update, delete on table public.tasks to authenticated;

-- goal_milestones: full CRUD
grant select, insert, update, delete on table public.goal_milestones to authenticated;

-- focus_sessions: read, insert, update (history preserved; no delete in app)
grant select, insert, update on table public.focus_sessions to authenticated;

-- distractions: read, insert, delete (reset log; no update in app)
grant select, insert, delete on table public.distractions to authenticated;

-- daily_stats: read, insert, update (upserted per stat_date; no delete in app)
grant select, insert, update on table public.daily_stats to authenticated;

-- daily_plans: full CRUD
grant select, insert, update, delete on table public.daily_plans to authenticated;

-- 4. Preserve full privileges for service_role (server-only admin operations)
grant all on table
  public.profiles,
  public.goals,
  public.tasks,
  public.goal_milestones,
  public.focus_sessions,
  public.distractions,
  public.daily_stats,
  public.daily_plans
to service_role;

-- 5. Safeguard: ensure Row Level Security remains enabled on every table
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.tasks enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.distractions enable row level security;
alter table public.daily_stats enable row level security;
alter table public.daily_plans enable row level security;
