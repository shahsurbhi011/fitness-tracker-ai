-- Migration: 0003_create_workout_engine
-- Packet: 004 — Workout Engine (Phase 1)
-- Creates the workout reference tables (exercises, workout_templates), the
-- user-owned plan aggregate + append-only immutable version table, the
-- session table (materialized at generation), RLS for all of them, and the
-- atomic generation RPC (persist + version + session materialization).
--
-- Deterministic persistence only: workout GENERATION (rule engines/services)
-- is Phase 2 and NOT implemented here. Reuses helpers from earlier migrations:
--   set_updated_at()      (0001)
--   current_profile_id()  (0002)
--
-- References:
--   implementation/packets/004_Workout_Engine.md v2.1.0 §12, §14, §17, §18, §22
--   docs/architecture/04_Database_Architecture.md

-- ===========================================================================
-- 1. Reference tables (RLS enabled; authenticated read-only) — Packet 004 §17.1
-- ===========================================================================
-- Reference tables hold no user data but still ENABLE RLS (consistent with the
-- Packet 002/003 "RLS on every public table" posture and the Supabase security
-- advisor). Each grants only SELECT to authenticated via an `using (true)`
-- policy and has NO write policy, so they are not user-writable (seeded via
-- migration / service role only).

-- 1a. exercises (Exercise Library — PD-EL-01/02) ----------------------------
create table if not exists public.exercises (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique,
  name                 text not null,
  movement_pattern     text not null,
  primary_muscles      text[] not null,
  secondary_muscles    text[] not null default '{}',
  mechanics            text not null check (mechanics in ('compound', 'isolation')),
  equipment            text[] not null default '{}',
  difficulty           text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  is_unilateral        boolean not null default false,
  contraindication_tags text[] not null default '{}',
  instructions         text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint exercises_movement_pattern_check check (
    movement_pattern in (
      'squat', 'hinge', 'lunge', 'horizontal_push', 'vertical_push',
      'horizontal_pull', 'vertical_pull', 'carry', 'core', 'cardio'
    )
  )
);

comment on table public.exercises is
  'Exercise Library reference catalog (Packet 004 §15). Read-only to authenticated; seeded via migration.';
comment on column public.exercises.equipment is
  'Required equipment (subset of @fitness/config EQUIPMENT). Empty array ⇒ bodyweight.';
comment on column public.exercises.contraindication_tags is
  'Conservative safety tags aligned with FitnessProfile.contraindications (condition:*/injury:*). ⚠ mappings pending medical sign-off (Packet 004 §22.2).';

create index if not exists idx_exercises_movement_pattern on public.exercises (movement_pattern);
create index if not exists idx_exercises_equipment on public.exercises using gin (equipment);
create index if not exists idx_exercises_primary_muscles on public.exercises using gin (primary_muscles);
create index if not exists idx_exercises_contraindication_tags on public.exercises using gin (contraindication_tags);

create trigger trg_exercises_set_updated_at
  before update on public.exercises
  for each row
  execute function public.set_updated_at();

-- 1b. workout_templates (base blueprints — PD-WM-03) ------------------------
create table if not exists public.workout_templates (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  split_type    text not null check (split_type in ('full_body', 'upper_lower', 'push_pull_legs')),
  days_per_week integer not null check (days_per_week between 1 and 7),
  definition    jsonb not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.workout_templates is
  'Reusable split blueprints (Packet 004 §14). Read-only to authenticated; seeded via migration.';
comment on column public.workout_templates.definition is
  'Template body: { days: WorkoutTemplateDay[] } (ordered slots). Slot setCount is a base value resolved by the VolumeEngine (Phase 2).';

create index if not exists idx_workout_templates_split on public.workout_templates (split_type, days_per_week);

create trigger trg_workout_templates_set_updated_at
  before update on public.workout_templates
  for each row
  execute function public.set_updated_at();

-- Reference-table RLS: authenticated SELECT only, no write policy.
alter table public.exercises enable row level security;
alter table public.workout_templates enable row level security;

grant select on public.exercises to authenticated;
grant select on public.workout_templates to authenticated;

create policy exercises_select_authenticated
  on public.exercises for select
  to authenticated
  using (true);

create policy workout_templates_select_authenticated
  on public.workout_templates for select
  to authenticated
  using (true);

-- ===========================================================================
-- 2. User-owned tables (RLS owner-only) — Packet 004 §17.2
-- ===========================================================================

-- 2a. workout_plans (aggregate — one active plan per user — PD-VER-01) ------
create table if not exists public.workout_plans (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null unique references public.profiles (id) on delete cascade,
  status              text not null default 'active' check (status in ('active', 'archived')),
  current_version     integer not null default 0,
  goal                text,
  split_type          text,
  weeks               integer,
  profile_version_ref text,
  latest_version      jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz
);

comment on table public.workout_plans is
  'Per-user workout plan aggregate (one row/user). Caches the latest resolved version (Packet 004 §14, §17.2).';
comment on column public.workout_plans.latest_version is
  'Cached WorkoutPlanVersion snapshot for the current version (served on read without regeneration — WK-NFR-004).';

create index if not exists idx_workout_plans_status on public.workout_plans (status);
create index if not exists idx_workout_plans_updated_at on public.workout_plans (updated_at);

create trigger trg_workout_plans_set_updated_at
  before update on public.workout_plans
  for each row
  execute function public.set_updated_at();

-- 2b. workout_plan_versions (append-only, immutable — PD-VER-01/03) ---------
create table if not exists public.workout_plan_versions (
  id           uuid primary key default gen_random_uuid(),
  plan_id      uuid not null references public.workout_plans (id) on delete cascade,
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  version      integer not null,
  snapshot     jsonb not null,
  generator_id text not null,
  created_at   timestamptz not null default now(),
  unique (plan_id, version)
);

comment on table public.workout_plan_versions is
  'Append-only immutable snapshots of generated workout plans (Packet 004 §18). Created only via fn_generate_workout_plan_v1.';
comment on column public.workout_plan_versions.snapshot is
  'Immutable fully-resolved WorkoutPlanVersion (schedule + safety summary) at generation time.';

create index if not exists idx_workout_plan_versions_owner_created
  on public.workout_plan_versions (owner_id, created_at desc);

-- 2c. workout_sessions (materialized at generation — PD-AN-01) --------------
create table if not exists public.workout_sessions (
  id           uuid primary key default gen_random_uuid(),
  plan_id      uuid not null references public.workout_plans (id) on delete cascade,
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  plan_version integer not null,
  week_index   integer not null,
  day_index    integer not null,
  status       text not null default 'scheduled' check (status in ('scheduled', 'completed', 'skipped')),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (plan_id, plan_version, week_index, day_index)
);

comment on table public.workout_sessions is
  'One row per (week, day) of a plan version. Materialized at generation as scheduled; transitions to completed/skipped (Packet 004 §14, §17.3, WK-DB-007).';

create index if not exists idx_workout_sessions_owner_plan_week
  on public.workout_sessions (owner_id, plan_id, week_index, day_index);

create trigger trg_workout_sessions_set_updated_at
  before update on public.workout_sessions
  for each row
  execute function public.set_updated_at();

-- 2d. RLS ------------------------------------------------------------------
alter table public.workout_plans enable row level security;
alter table public.workout_plan_versions enable row level security;
alter table public.workout_sessions enable row level security;

-- Plans: full owner access (writes normally flow through the RPC, but the
-- aggregate is owner-scoped per Packet 004 §17.2).
grant select, insert, update, delete on public.workout_plans to authenticated;

create policy workout_plans_select_own
  on public.workout_plans for select
  using (owner_id = public.current_profile_id());

create policy workout_plans_insert_own
  on public.workout_plans for insert
  with check (owner_id = public.current_profile_id());

create policy workout_plans_update_own
  on public.workout_plans for update
  using (owner_id = public.current_profile_id())
  with check (owner_id = public.current_profile_id());

create policy workout_plans_delete_own
  on public.workout_plans for delete
  using (owner_id = public.current_profile_id());

-- Versions: owner may READ only. No insert/update/delete grants — version rows
-- are created exclusively by fn_generate_workout_plan_v1 (SECURITY DEFINER),
-- guaranteeing immutability from the client's perspective (WK-DB-002).
grant select on public.workout_plan_versions to authenticated;

create policy workout_plan_versions_select_own
  on public.workout_plan_versions for select
  using (owner_id = public.current_profile_id());

-- Sessions: owner may READ and UPDATE (completion). INSERT is NOT granted —
-- sessions are created only at generation via the RPC (WK-DB-007). No DELETE.
grant select, update on public.workout_sessions to authenticated;

create policy workout_sessions_select_own
  on public.workout_sessions for select
  using (owner_id = public.current_profile_id());

create policy workout_sessions_update_own
  on public.workout_sessions for update
  using (owner_id = public.current_profile_id())
  with check (owner_id = public.current_profile_id());

-- ===========================================================================
-- 3. Atomic generation RPC (persist + version + session materialization)
--    Packet 004 §17.3 / WK-DB-006 / WK-DB-007
-- ===========================================================================
-- The service layer (Phase 2) runs the deterministic engines and passes the
-- fully-resolved plan aggregate (p_plan), the immutable snapshot (p_snapshot),
-- the generator id, and the list of sessions to materialize (p_sessions:
-- [{ "weekIndex": int, "dayIndex": int }, ...]). This RPC ONLY persists,
-- atomically: upsert aggregate → increment version → append immutable version
-- → materialize scheduled sessions for the new version. Ownership is inherent
-- (owner_id = current_profile_id()); regeneration produces a fresh version with
-- its own sessions and never mutates prior versions.
create or replace function public.fn_generate_workout_plan_v1(
  p_plan jsonb,
  p_snapshot jsonb,
  p_generator_id text,
  p_sessions jsonb
)
returns public.workout_plans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_row public.workout_plans;
  v_next integer;
begin
  if v_profile_id is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  insert into public.workout_plans (
    owner_id, status, current_version, goal, split_type, weeks,
    profile_version_ref, latest_version
  )
  values (
    v_profile_id,
    'active',
    1,
    p_plan ->> 'goal',
    p_plan ->> 'splitType',
    nullif(p_plan ->> 'weeks', '')::integer,
    p_plan ->> 'profileVersionRef',
    p_snapshot
  )
  on conflict (owner_id) do update
    set status = 'active',
        current_version = public.workout_plans.current_version + 1,
        goal = excluded.goal,
        split_type = excluded.split_type,
        weeks = excluded.weeks,
        profile_version_ref = excluded.profile_version_ref,
        latest_version = excluded.latest_version,
        deleted_at = null
  returning * into v_row;

  v_next := v_row.current_version;

  insert into public.workout_plan_versions (plan_id, owner_id, version, snapshot, generator_id)
  values (v_row.id, v_profile_id, v_next, p_snapshot, p_generator_id);

  insert into public.workout_sessions (plan_id, owner_id, plan_version, week_index, day_index, status)
  select v_row.id, v_profile_id, v_next,
         (s ->> 'weekIndex')::integer,
         (s ->> 'dayIndex')::integer,
         'scheduled'
    from jsonb_array_elements(coalesce(p_sessions, '[]'::jsonb)) as s;

  return v_row;
end;
$$;

grant execute on function public.fn_generate_workout_plan_v1(jsonb, jsonb, text, jsonb) to authenticated;
