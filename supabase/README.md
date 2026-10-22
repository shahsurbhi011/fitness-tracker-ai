# Supabase — Database Reference

Local Supabase project for Fitness Tracker AI. This directory holds the
version-controlled schema (migrations), row-level security, helper functions,
and RPCs. Generated TypeScript types live in `packages/types/src/database.ts`
and are produced by `scripts/gen-types.sh` (ADR-004: Supabase-first, generated
types, RLS).

## Local workflow

```bash
npx supabase start          # start the local stack (Docker)
npx supabase db reset       # drop + re-apply all migrations (wipes data)
bash scripts/gen-types.sh   # regenerate packages/types/src/database.ts
npx supabase status         # URLs + keys (Studio :54323, Inbucket :54324)
```

> `db reset` recreates the database from migrations and **wipes all data**,
> including any admin-created users. Seed data belongs in `supabase/seed*`.

## Migrations

Forward-only, applied in lexical order (Packet 002 §9.4 / ADR-004). Never edit a
migration once it has been applied to a shared/deployed environment.

| Migration                             | Packet                   | Summary                                                                                                                                                                                                                                                 |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0001_create_profiles.sql`            | 002 — IAM                | `profiles` table; `set_updated_at()` trigger; auto-provisioning trigger on `auth.users`; owner-only RLS                                                                                                                                                 |
| `0002_create_fitness_assessments.sql` | 003 — Fitness Assessment | `fitness_assessments` + append-only `fitness_assessment_versions`; `current_profile_id()` helper; `fn_submit_fitness_assessment_v1` RPC; owner-only RLS                                                                                                 |
| `0003_create_workout_engine.sql`      | 004 — Workout Engine     | Reference tables `exercises` + `workout_templates` (RLS, authenticated read-only); user-owned `workout_plans` + append-only `workout_plan_versions`; `workout_sessions` (materialized at generation); `fn_generate_workout_plan_v1` RPC; owner-only RLS |
| `0004_seed_workout_reference.sql`     | 004 — Workout Engine     | Seeds the v1 Exercise Library catalog (55 exercises, all 10 movement patterns) and 3 base workout templates as forward-only reference data (idempotent)                                                                                                 |

## Helper functions

| Function               | Security        | Purpose                                                                              |
| ---------------------- | --------------- | ------------------------------------------------------------------------------------ |
| `set_updated_at()`     | trigger         | Maintains `updated_at` on row update                                                 |
| `handle_new_user()`    | DEFINER         | Provisions a `profiles` row when an `auth.users` row is created                      |
| `current_profile_id()` | DEFINER, STABLE | Resolves `auth.uid()` → `profiles.id`; used by RLS policies on all user-owned tables |

## RPCs

| RPC                                                                                                  | Security | Purpose                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fn_submit_fitness_assessment_v1(p_assessment_id uuid, p_profile jsonb)`                             | DEFINER  | Atomically snapshots an immutable assessment version and flips the aggregate to `submitted`. Versioned (`_v1`) so submission logic can evolve without breaking callers.                                                                        |
| `fn_generate_workout_plan_v1(p_plan jsonb, p_snapshot jsonb, p_generator_id text, p_sessions jsonb)` | DEFINER  | Atomically upserts the workout plan aggregate, increments the version, appends an immutable version snapshot, and materializes the new version's `workout_sessions` as `scheduled` — one transaction. Persistence only; generation is Phase 2. |

## Row Level Security

Every user-owned table enables RLS with **owner-only** policies; `anon` receives
no privileges. Ownership is resolved via `current_profile_id()`. **Reference
tables** (`exercises`, `workout_templates`) also enable RLS but with a single
authenticated `select`-only policy (no write policy — seeded via migration).

```
owner_id = public.current_profile_id()   -- = profiles.id for auth.uid()
```

| Table                         | SELECT        | INSERT           | UPDATE             | DELETE        |
| ----------------------------- | ------------- | ---------------- | ------------------ | ------------- |
| `profiles`                    | owner         | owner            | owner              | owner         |
| `fitness_assessments`         | owner         | owner            | owner              | owner         |
| `fitness_assessment_versions` | owner         | — (via RPC only) | — (immutable)      | — (immutable) |
| `exercises`                   | authenticated | —                | —                  | —             |
| `workout_templates`           | authenticated | —                | —                  | —             |
| `workout_plans`               | owner         | owner            | owner              | owner         |
| `workout_plan_versions`       | owner         | — (via RPC only) | — (immutable)      | — (immutable) |
| `workout_sessions`            | owner         | — (via RPC only) | owner (completion) | —             |

## Conventions

- UUID v4 primary keys (`gen_random_uuid()`); UUID v7 is the documented future
  target (`04_Database_Architecture.md §3`).
- `created_at` / `updated_at` timestamps on mutable tables; `deleted_at` reserved
  for future soft delete.
- Dynamic questionnaire answers are stored as validated **JSONB** (single schema
  source of truth in `@fitness/validation`), not per-question rows.

## Future considerations (not implemented)

- **GIN index on JSONB** (`fitness_assessments.answers` / version snapshots) once
  analytics or answer-level querying is introduced.
- **Soft delete** activation via `deleted_at` filters + policies.
- **Audit logging** of sensitive (medical) data access.
- UUID v7 migration when the Postgres version supports it natively.
