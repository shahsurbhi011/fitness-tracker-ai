# Packet 003 — Phase 1 Implementation Report

| Field            | Value                             |
| ---------------- | --------------------------------- |
| Packet           | 003 — Fitness Assessment          |
| Phase            | 1 — Data Layer & Shared Contracts |
| Status           | Complete — Awaiting manual review |
| Date             | 2026-06-30                        |
| Engineer / Agent | Claude Code                       |

---

## 1. Scope Completed (exactly the approved list)

- Database migration (`fitness_assessments`, `fitness_assessment_versions`)
- Row Level Security (owner-only) + grants
- Atomic submit RPC + owner-resolution helper
- Generated Supabase database types
- Shared types (assessment domain + Fitness Profile contract)
- Shared validation (draft + submit Zod schemas)
- Shared config (option sets, limits, multipliers, profile version)

**Not implemented (correctly out of Phase 1 scope):** API routes, services, repository, web UI, mobile UI.

---

## 2. Files Created

| File                                                      | Purpose                                                                                                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `supabase/migrations/0002_create_fitness_assessments.sql` | Tables, indexes, RLS, `current_profile_id()` helper, `fn_submit_fitness_assessment_v1` RPC, `updated_at` trigger   |
| `packages/config/src/assessment.ts`                       | Option sets, limits, activity multipliers, `PROFILE_VERSION` (single source of truth)                              |
| `packages/types/src/assessment.ts`                        | Enum unions (derived from config), `AssessmentAnswers`, `Assessment`, `FitnessProfile`, `AssessmentVersionSummary` |
| `packages/validation/src/assessment.ts`                   | `assessmentDraftSchema`, `assessmentSubmitSchema` (+ cross-field rules), inferred input types                      |

## 3. Files Modified

| File                               | Change                                                                |
| ---------------------------------- | --------------------------------------------------------------------- |
| `packages/config/src/index.ts`     | Re-export `./assessment`                                              |
| `packages/types/package.json`      | Add `@fitness/config` workspace dependency                            |
| `packages/types/src/index.ts`      | Re-export `./assessment`                                              |
| `packages/types/src/database.ts`   | **Regenerated** — now includes the two assessment tables + submit RPC |
| `packages/validation/src/index.ts` | Re-export `./assessment`                                              |
| `pnpm-lock.yaml`                   | New workspace dependency                                              |

---

## 4. Verification Evidence

| Check                     | Result                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm lint`               | 8/8 pass                                                                                        |
| `pnpm typecheck`          | 8/8 pass                                                                                        |
| `pnpm build`              | 1/1 (web build intact)                                                                          |
| `supabase db reset`       | `Applying 0001…`, `Applying 0002…`, `Finished`                                                  |
| RLS enabled (both tables) | `relrowsecurity = t`                                                                            |
| Policies                  | 4 owner-only on `fitness_assessments`; 1 SELECT-only on `fitness_assessment_versions`           |
| Functions                 | `current_profile_id`, `fn_submit_fitness_assessment_v1` (both SECURITY DEFINER)                 |
| Draft → submit (RPC)      | Atomic: status `draft`(v0) → `submitted`(v1); exactly one version row created                   |
| Cross-user isolation      | User B sees 0 of User A's assessments                                                           |
| Version immutability      | Direct `UPDATE` on versions → `permission denied` (no grant)                                    |
| Cascade                   | Deleting auth users removed assessments (0 remaining)                                           |
| Generated types           | `fitness_assessments`, `fitness_assessment_versions`, `fn_submit_fitness_assessment_v1` present |

---

## 5. Architecture / ADR & Spec Compliance

- **ADR-004 (Supabase-first):** SQL migration + generated types + RLS; no ORM.
- **Packet 002 §9.4-D pattern:** ownership via `owner_id → profiles.id`, resolved with `current_profile_id()`; `anon` has no grants.
- **D1** `fitness_assessments` naming · **D2** one aggregate/user (UNIQUE `owner_id`) · **D3** append-only immutable versions (SELECT-only; created solely by the RPC) · **D7** atomic submit RPC.
- **§13 contract:** `FitnessProfile` type defined as the cross-packet contract (derivation logic is Phase 2 service work).

---

## 6. Declared Deviations / Notes

| Item                          | Note                                                                                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `assessment_answers` table    | Per **D6**, superseded by validated JSONB `answers`. Recommend reconciling `04_Database_Architecture.md §6` to match.                   |
| `current_profile_id()` helper | New reusable owner-resolution function (SECURITY DEFINER, STABLE) — will be reused by future user-owned tables.                         |
| UUID                          | v4 (`gen_random_uuid()`), consistent with Packet 002 §9.4-B.                                                                            |
| Profile derivation            | Only the **type contract** is in Phase 1; the deterministic BMI/BMR/TDEE/clearance computation is `AssessmentProfileService` (Phase 2). |
| Mobile offline (D4)           | Deferred; not applicable to Phase 1.                                                                                                    |

---

## 7. Outstanding Work (later phases)

- Phase 2: repository, services (Assessment, Profile-normalization, business-rule validation), `/api/v1/assessments/*` routes, integration + RLS-regression tests.
- Phase 3: web wizard (React Hook Form + Zod). Phase 4: mobile (online-first).
- Formal automated test suite (Vitest) still pending toolchain sign-off (§9.4-O).

---

## 8. Notes

- Local Supabase stack running (Studio `http://127.0.0.1:54323`); DB-level functional checks executed via `psql`.
- Nothing committed; all work is in the working tree pending review.
