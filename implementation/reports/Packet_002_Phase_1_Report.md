# Packet 002 — Phase 1 Implementation Report

| Field            | Value                                                             |
| ---------------- | ----------------------------------------------------------------- |
| Packet           | 002 — Identity & Access Management                                |
| Phase            | 1 — Shared Contracts + Database Migration + RLS + Generated Types |
| Status           | Complete — Approved                                               |
| Date             | 2026-06-30                                                        |
| Engineer / Agent | Claude Code                                                       |

---

## 1. Scope Completed

- `profiles` table migration with constraints and indexes.
- Automatic, idempotent identity provisioning trigger on `auth.users`.
- `updated_at` maintenance trigger.
- Row Level Security enabled with owner-only policies and table grants.
- Generated Supabase database types.
- Shared package updates (`types`, `config`, `validation`).
- Identity validation schemas.
- Functional verification against the local Supabase/Postgres environment.

This satisfies the Phase 1 portion of Packet 002 §16–§18, §20, §24, and §9.4.

---

## 2. Files Created

| File                                           | Purpose                                                        |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `supabase/migrations/0001_create_profiles.sql` | `profiles` table, indexes, triggers, RLS policies, grants      |
| `packages/types/src/database.ts`               | Generated Supabase database types (via `scripts/gen-types.sh`) |
| `scripts/gen-types.sh`                         | Regenerates database types from the local stack (ADR-004)      |

## 3. Files Modified

| File                               | Change                                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `packages/config/src/index.ts`     | Added `PASSWORD_MIN_LENGTH`, `DISPLAY_NAME_MAX_LENGTH`, `AVATAR_URL_MAX_LENGTH`                                              |
| `packages/types/src/index.ts`      | Added `Profile`; `ApiErrorCode` + `SESSION_EXPIRED`; `ApiMeta` optional `requestId`/`timestamp`; re-export `Database`/`Json` |
| `packages/validation/src/index.ts` | Added `register`/`login`/`passwordReset`/`profileUpdate` strict schemas + inferred types                                     |
| `packages/validation/package.json` | Added `@fitness/config` workspace dependency                                                                                 |
| `pnpm-lock.yaml`                   | Reflects the new workspace dependency                                                                                        |

## 4. Files Removed

| File                           | Reason                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------- |
| `supabase/migrations/.gitkeep` | Placeholder no longer needed (real migration present); the CLI warned on the invalid filename |

---

## 5. Verification Evidence

| Check                              | Result                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| `pnpm lint`                        | 8/8 workspaces pass                                                            |
| `pnpm typecheck`                   | 8/8 workspaces pass                                                            |
| `pnpm build`                       | 1/1 (web; `/api/v1/health` intact)                                             |
| `supabase db reset`                | `Applying migration 0001_create_profiles.sql … Finished`                       |
| RLS enabled on `profiles`          | `relrowsecurity = t`                                                           |
| Policies present                   | 4 (SELECT/INSERT/UPDATE/DELETE, owner-only)                                    |
| Triggers present                   | `trg_auth_user_created` (auth.users), `trg_profiles_set_updated_at` (profiles) |
| `handle_new_user` SECURITY DEFINER | `prosecdef = t`                                                                |
| Indexes                            | PK, unique `auth_user_id`, `email`, `created_at`, `updated_at`                 |
| Provisioning                       | 2 `auth.users` inserts → 2 `profiles` auto-created                             |
| RLS — user A                       | sees only `a@example.com` (1 row)                                              |
| RLS — user B                       | sees only `b@example.com` (1 row)                                              |
| RLS — anonymous                    | denied (no grant)                                                              |
| RLS — A updating B                 | `UPDATE 0` (blocked)                                                           |
| `ON DELETE CASCADE`                | deleting auth users removed their profiles                                     |

---

## 6. Approved Implementation Deviations

| Deviation                                                                | Rationale                                                                                                                                    | Status               |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Primary keys use UUID v4 (`gen_random_uuid()`) instead of UUID v7        | UUID v7 requires PostgreSQL 18 / an extension; `04_Database_Architecture.md` §3 lists v4 as the approved fallback                            | Approved by reviewer |
| `packages/types/src/database.ts` initially hand-authored, then generated | Allowed the workspace to type-check before Docker was available; replaced with the real generated file once the local stack was up (ADR-004) | Resolved             |

---

## 7. Outstanding Work

- None for Phase 1.
- Carried into later phases: backend services/middleware/API (Phase 2), web auth UI (Phase 3), mobile parity (Phase 4), hardening/observability/tests (Phase 5).
- Test toolchain (§9.4-O) remains pending confirmation; relevant from Phase 2 verification onward.

---

## 8. Notes

- The local Supabase stack (Docker) is used for verification; Studio at `http://127.0.0.1:54323`.
- No changes have been committed; all work is in the working tree pending packet-level sign-off.
