-- Migration: 0001_create_profiles
-- Packet: 002 — Identity & Access Management
-- Creates the application profile table, indexes, ownership trigger, the
-- automatic provisioning trigger on auth.users, and Row Level Security.
--
-- References:
--   docs/architecture/04_Database_Architecture.md
--   implementation/packets/002_Identity_Access_Management.md §16–§18, §9.4

-- 1. Table -------------------------------------------------------------------
-- id uses gen_random_uuid() (UUID v4). UUID v7 is preferred per doc 04 §3 but
-- requires Postgres 18 / an extension; v4 is the documented fallback.
create table if not exists public.profiles (
  id                   uuid primary key default gen_random_uuid(),
  auth_user_id         uuid not null unique references auth.users (id) on delete cascade,
  email                text not null,
  display_name         text,
  avatar_url           text,
  onboarding_completed boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  deleted_at           timestamptz
);

comment on table public.profiles is
  'Application profile owned by the user. Identity/credentials are owned by auth.users (Packet 002).';

-- 2. Indexes -----------------------------------------------------------------
-- PK(id) and UNIQUE(auth_user_id) indexes are created by the constraints above.
create index if not exists idx_profiles_email      on public.profiles (email);
create index if not exists idx_profiles_created_at  on public.profiles (created_at);
create index if not exists idx_profiles_updated_at  on public.profiles (updated_at);

-- 3. updated_at maintenance --------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 4. Automatic, idempotent profile provisioning ------------------------------
-- Runs as table owner (security definer) so the profile is created during
-- sign-up even though the new user's JWT is not yet the acting role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (auth_user_id, email)
  values (new.id, new.email)
  on conflict (auth_user_id) do nothing;
  return new;
end;
$$;

create trigger trg_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 5. Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;

-- Table privileges: the `authenticated` role may operate on the table, but RLS
-- below restricts it to the owner's rows. `anon` receives no privileges, so
-- anonymous access is denied at both the grant and policy layers (defense in
-- depth). `service_role` (server-side) retains access and bypasses RLS.
grant select, insert, update, delete on public.profiles to authenticated;

-- Owner-only access: the authenticated user may act on their own row only.
create policy profiles_select_own
  on public.profiles
  for select
  using (auth.uid() = auth_user_id);

create policy profiles_insert_own
  on public.profiles
  for insert
  with check (auth.uid() = auth_user_id);

create policy profiles_update_own
  on public.profiles
  for update
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

create policy profiles_delete_own
  on public.profiles
  for delete
  using (auth.uid() = auth_user_id);
