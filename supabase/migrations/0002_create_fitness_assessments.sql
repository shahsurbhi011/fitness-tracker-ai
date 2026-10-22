-- Migration: 0002_create_fitness_assessments
-- Packet: 003 — Fitness Assessment (Phase 1)
-- Creates the assessment aggregate + append-only immutable version table, RLS,
-- an owner-resolution helper, the atomic submit function, and indexes.
--
-- References:
--   implementation/packets/003_Fitness_Assessment.md §10–§13, §4 (D1–D7)
--   docs/architecture/04_Database_Architecture.md

-- 0. Owner-resolution helper -------------------------------------------------
-- Maps the authenticated user (auth.uid()) to their application profile id.
-- Reused by RLS policies on all user-owned tables (Packet 002 §9.4-D).
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid();
$$;

-- 1. fitness_assessments (aggregate — one row per user) ----------------------
create table if not exists public.fitness_assessments (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null unique references public.profiles (id) on delete cascade,
  status          text not null default 'draft' check (status in ('draft', 'submitted')),
  current_version integer not null default 0,
  answers         jsonb not null default '{}'::jsonb,
  profile         jsonb,
  submitted_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

comment on table public.fitness_assessments is
  'Per-user fitness assessment aggregate (one row/user). Draft answers + latest normalized profile (Packet 003).';
comment on column public.fitness_assessments.answers is
  'Canonical AssessmentAnswers object (working draft answers). Shape defined in @fitness/types and validated by @fitness/validation.';
comment on column public.fitness_assessments.profile is
  'Latest derived FitnessProfile (cross-packet contract). NULL until first submission.';

create index if not exists idx_fitness_assessments_status on public.fitness_assessments (status);
create index if not exists idx_fitness_assessments_updated_at on public.fitness_assessments (updated_at);

create trigger trg_fitness_assessments_set_updated_at
  before update on public.fitness_assessments
  for each row
  execute function public.set_updated_at();

-- 2. fitness_assessment_versions (append-only, immutable) --------------------
create table if not exists public.fitness_assessment_versions (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.fitness_assessments (id) on delete cascade,
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  version       integer not null,
  answers       jsonb not null,
  profile       jsonb not null,
  created_at    timestamptz not null default now(),
  unique (assessment_id, version)
);

comment on table public.fitness_assessment_versions is
  'Append-only immutable snapshots of submitted assessments (answers + derived profile).';
comment on column public.fitness_assessment_versions.answers is
  'Immutable snapshot of the canonical AssessmentAnswers object at submission time.';
comment on column public.fitness_assessment_versions.profile is
  'Immutable snapshot of the derived FitnessProfile at submission time.';

create index if not exists idx_fitness_assessment_versions_owner_created
  on public.fitness_assessment_versions (owner_id, created_at desc);

-- 3. Row Level Security ------------------------------------------------------
alter table public.fitness_assessments enable row level security;
alter table public.fitness_assessment_versions enable row level security;

-- Aggregate: full owner access; anon has no privileges.
grant select, insert, update, delete on public.fitness_assessments to authenticated;

create policy fitness_assessments_select_own
  on public.fitness_assessments for select
  using (owner_id = public.current_profile_id());

create policy fitness_assessments_insert_own
  on public.fitness_assessments for insert
  with check (owner_id = public.current_profile_id());

create policy fitness_assessments_update_own
  on public.fitness_assessments for update
  using (owner_id = public.current_profile_id())
  with check (owner_id = public.current_profile_id());

create policy fitness_assessments_delete_own
  on public.fitness_assessments for delete
  using (owner_id = public.current_profile_id());

-- Versions: owner may READ only. No insert/update/delete grants — version rows
-- are created exclusively by fn_submit_fitness_assessment (SECURITY DEFINER),
-- guaranteeing immutability from the client's perspective.
grant select on public.fitness_assessment_versions to authenticated;

create policy fitness_assessment_versions_select_own
  on public.fitness_assessment_versions for select
  using (owner_id = public.current_profile_id());

-- 4. Atomic submit -----------------------------------------------------------
-- Verifies ownership and draft status, snapshots an immutable version, and flips
-- the aggregate to submitted — all in one transaction. The caller supplies the
-- deterministically derived profile (computed in the service layer, Phase 2).
-- Versioned name (`_v1`) so submission logic can evolve without breaking callers.
create or replace function public.fn_submit_fitness_assessment_v1(
  p_assessment_id uuid,
  p_profile jsonb
)
returns public.fitness_assessments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_row public.fitness_assessments;
  v_next integer;
begin
  select * into v_row from public.fitness_assessments where id = p_assessment_id;
  if not found then
    raise exception 'assessment not found' using errcode = 'P0002';
  end if;
  if v_row.owner_id is distinct from v_profile_id then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_row.status <> 'draft' then
    raise exception 'assessment already submitted' using errcode = '23505';
  end if;

  v_next := v_row.current_version + 1;

  insert into public.fitness_assessment_versions (assessment_id, owner_id, version, answers, profile)
  values (v_row.id, v_row.owner_id, v_next, v_row.answers, p_profile);

  update public.fitness_assessments
     set status = 'submitted',
         current_version = v_next,
         profile = p_profile,
         submitted_at = now()
   where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.fn_submit_fitness_assessment_v1(uuid, jsonb) to authenticated;
