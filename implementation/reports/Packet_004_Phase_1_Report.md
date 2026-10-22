# Packet 004 — Phase 1 Implementation Report

| Field            | Value                                                    |
| ---------------- | -------------------------------------------------------- |
| Packet           | 004 — Workout Engine                                     |
| Phase            | 1 — Data Layer, Shared Contracts & Reference Catalog     |
| Spec             | `implementation/packets/004_Workout_Engine.md` v2.1.0    |
| Status           | Complete — Awaiting manual architecture review           |
| Date             | 2026-07-01                                               |
| Engineer / Agent | Claude Code                                              |
| Platform         | Web-First (backend/data layer; contracts cross-platform) |

---

## 1. Executive Summary

Phase 1 establishes the **deterministic data foundation** for the Workout Engine with **no generation logic**. It delivers migration `0003_create_workout_engine.sql` (two reference tables, the user-owned plan aggregate, an append-only immutable version table, and the session table), migration `0004_seed_workout_reference.sql` (a v1 in-house Exercise Library of 55 exercises spanning all 10 movement patterns, plus 3 base workout templates), the atomic generation/persistence RPC `fn_generate_workout_plan_v1` (which materializes sessions and appends immutable versions in one transaction), regenerated Supabase types, and the shared `@fitness/config` / `@fitness/types` / `@fitness/validation` contracts.

All work adheres to Packet 004 v2.1.0, ADR-001…008, the Web-First strategy, and the Packet 002/003 patterns (owner-only RLS via `current_profile_id()`, append-only versioning via SECURITY DEFINER RPC, generated types, shared Zod). The five approved v2.1.0 refinements are reflected at the data layer: **session materialization at generation** (sessions created only by the RPC, starting `scheduled`), **workout versioning** (immutable, append-only), **`RecommendedIntensity` reuse** (no `IntensityLevel`), **reference-table RLS with authenticated read-only policies**, and structural placement of the **Safety Context** contract for Phase 2.

**No rule engines, services, repositories, API routes, generation logic, web/mobile UI, AI, analytics, or notifications were implemented** — all correctly deferred. Verification is fully green: `pnpm lint` (8/8), `pnpm typecheck` (8/8), `pnpm build` (1/1), plus a full DB / RLS / versioning / session-materialization regression executed against the local Supabase stack.

---

## 2. Scope Implemented (exactly the approved list)

| #   | Approved scope item      | Delivered                                                                                                   |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 1   | Database migration       | `0003_create_workout_engine.sql` (+ reference seed `0004`) applies cleanly                                  |
| 2   | Workout tables           | `workout_plans`, `workout_plan_versions`, `workout_sessions` (+ reference `exercises`, `workout_templates`) |
| 3   | Exercise catalog         | 55-exercise v1 catalog seeded; all 10 movement patterns × equipment tiers                                   |
| 4   | Workout template schema  | `workout_templates` table + JSONB `definition` shape; 3 base templates seeded                               |
| 5   | Shared configuration     | `packages/config/src/workout.ts` — enums + approved §16.8 numeric tables                                    |
| 6   | Shared types             | `packages/types/src/workout.ts` — full §14 domain model + generator seam + `SafetyContext`                  |
| 7   | Shared validation        | `packages/validation/src/workout.ts` — §25.1 request/query schemas                                          |
| 8   | Session materialization  | `fn_generate_workout_plan_v1` creates `scheduled` sessions per (week, day)                                  |
| 9   | Workout versioning       | Append-only immutable `workout_plan_versions` + version increment in RPC                                    |
| 10  | Generated database types | `packages/types/src/database.ts` regenerated (5 tables + RPC)                                               |

**Explicitly NOT implemented (correctly deferred):** Rule Engines, Services, Repository Layer, API Routes, Workout Generation, Web UI, AI Integration, Mobile, Analytics, Notifications.

---

## 3. Files Created

| File                                                  | Purpose                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `supabase/migrations/0003_create_workout_engine.sql`  | Reference tables (`exercises`, `workout_templates`) with RLS + authenticated read-only policies; user-owned `workout_plans`, append-only `workout_plan_versions`, `workout_sessions`; indexes, triggers; `fn_generate_workout_plan_v1` RPC (atomic persist + version + session materialization)                                                                                    |
| `supabase/migrations/0004_seed_workout_reference.sql` | Forward-only, idempotent reference data: 55-exercise v1 catalog + 3 base templates                                                                                                                                                                                                                                                                                                 |
| `packages/config/src/workout.ts`                      | Taxonomy + plan enums (`MOVEMENT_PATTERNS`, `MUSCLE_GROUPS`, `EXERCISE_MECHANICS`, `EXERCISE_DIFFICULTIES`, `SPLIT_TYPES`, `SLOT_ROLES`, `SESSION_STATUS`, `PLAN_STATUS`, `CARDIO_INTENSITIES`), generation constants (`WORKOUT_GENERATOR_ID`, `MESOCYCLE_WEEKS`, `MAX_TRAINING_DAYS`), and approved §16.8 tables (`VOLUME_BY_EXPERIENCE`, `GOAL_PRESCRIPTIONS`, `INTENSITY_CAPS`) |
| `packages/types/src/workout.ts`                       | §14 domain contracts: `Exercise`, `WorkoutTemplate*`, `WorkoutSlot`, `WorkoutPlan`, `WorkoutPlanVersion`, `PlanWeek/Day`, `ExercisePrescription`, `CardioPrescription`, `PlanSafetySummary`, `SafetyContext`, `WorkoutSession`, `WorkoutGenerationInput`, `WorkoutGenerator`                                                                                                       |
| `packages/validation/src/workout.ts`                  | §25.1 Zod schemas: `exerciseListQuerySchema`, `sessionsWeekQuerySchema`, `sessionCompleteSchema`, `workoutHistoryQuerySchema` (+ inferred types)                                                                                                                                                                                                                                   |
| `implementation/reports/Packet_004_Phase_1_Report.md` | This report                                                                                                                                                                                                                                                                                                                                                                        |

## 4. Files Modified

| File                               | Change                                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/config/src/index.ts`     | Re-export `./workout`                                                                                                                                                    |
| `packages/types/src/index.ts`      | Re-export `./workout` (type-only)                                                                                                                                        |
| `packages/validation/src/index.ts` | Re-export `./workout`                                                                                                                                                    |
| `packages/types/src/database.ts`   | Regenerated — adds `exercises`, `workout_templates`, `workout_plans`, `workout_plan_versions`, `workout_sessions`, and `fn_generate_workout_plan_v1`                     |
| `supabase/README.md`               | Added migrations `0003`/`0004`, the `fn_generate_workout_plan_v1` RPC row, and reference/workout RLS rows to keep the DB reference accurate (parity with Packet 002/003) |

No ADRs, architecture docs, PRD, design docs, foundation docs, Product Decisions, or prior packets/reports were modified. No application/engine/service/route/UI code was written.

---

## 5. Verification Results (mandatory)

| Check                            | Command                | Result                                             |
| -------------------------------- | ---------------------- | -------------------------------------------------- |
| Lint                             | `pnpm lint`            | ✅ 8/8 workspaces pass                             |
| Typecheck                        | `pnpm typecheck`       | ✅ 8/8 workspaces pass                             |
| Build                            | `pnpm build`           | ✅ 1/1 (web) builds; packages type-clean           |
| Migration apply                  | `supabase db reset`    | ✅ 0001→0004 apply cleanly, reproducibly           |
| Generated types                  | `scripts/gen-types.sh` | ✅ 5 tables + RPC present; typecheck consumes them |
| DB / RLS / versioning / sessions | psql regression        | ✅ all assertions pass (§6–§10)                    |

The deferred mobile (Expo) app remains type-clean and compilable (mobile typecheck/lint pass); no mobile features added.

---

## 6. Database Verification

Executed against the local Supabase stack (`supabase db reset` then a scripted psql regression; DB then reset to a clean reference-only state).

- **Tables present (5):** `exercises`, `workout_templates`, `workout_plans`, `workout_plan_versions`, `workout_sessions`.
- **Reference data:** `exercises = 55`, `distinct movement_pattern = 10` (squat 5, hinge 7, lunge 5, horizontal_push 8, vertical_push 5, horizontal_pull 7, vertical_pull 4, carry 2, core 5, cardio 7), `workout_templates = 3` (`full-body-3day`, `upper-lower-4day`, `push-pull-legs-6day`).
- **Idempotency / reproducibility:** a second `db reset` re-applies all migrations and yields the same reference counts (55 / 3 / 0 plans); seed uses `on conflict (slug) do nothing`.
- **Constraints:** `check` constraints enforce `mechanics`, `difficulty`, `movement_pattern`, `split_type`, plan/session `status`; `unique (owner_id)` on plans (one active plan/user); `unique (plan_id, version)`; `unique (plan_id, plan_version, week_index, day_index)`; GIN indexes on `equipment` / `primary_muscles` / `contraindication_tags`.
- **Helper reuse:** `set_updated_at()` (0001) and `current_profile_id()` (0002) reused; no duplication.

---

## 7. RLS Verification

RLS is **enabled on all five tables**. Behavior confirmed by simulating two authenticated users (JWT `sub` → `current_profile_id()`):

| Assertion                                                                      | Result                                                                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `relrowsecurity = true` on all 5 tables                                        | ✅                                                                              |
| Reference tables have an authenticated **SELECT-only** policy, no write policy | ✅ (`exercises_select_authenticated`, `workout_templates_select_authenticated`) |
| Authenticated user can READ `exercises` (55) and `workout_templates` (3)       | ✅                                                                              |
| Authenticated user CANNOT write reference tables                               | ✅ `permission denied for table exercises`                                      |
| `workout_plans` owner-only for SELECT/INSERT/UPDATE/DELETE                     | ✅                                                                              |
| `workout_plan_versions` owner **SELECT only** (no write grant)                 | ✅                                                                              |
| `workout_sessions` owner SELECT + UPDATE; **no INSERT/DELETE grant**           | ✅                                                                              |
| Cross-user isolation: User 2 sees User 1's plans/versions/sessions             | ✅ 0 / 0 / 0                                                                    |

Grants confirmed: `exercises`/`workout_templates` → SELECT only; `workout_plan_versions` → SELECT only; `workout_sessions` → SELECT + UPDATE; `workout_plans` → full owner CRUD. (`REFERENCES`/`TRIGGER`/`TRUNCATE` are owner-level defaults and do not affect the authenticated role's data access.)

---

## 8. Session Materialization Verification

Confirms the v2.1.0 refinement (sessions created **only** at generation, starting `scheduled` — WK-DB-007):

- RPC call #1 (`p_sessions` = 3 days) → `workout_sessions = 3`, **all `scheduled`**.
- RPC call #2 / regenerate (`p_sessions` = 4 days) → new version's sessions added; per-version counts: **v1 = 3, v2 = 4** (prior version's sessions preserved, not mutated).
- Direct client INSERT into `workout_sessions` → ✅ **denied** (`permission denied`), proving sessions cannot be created outside generation.
- Session completion: owner UPDATE of a `scheduled` session → `completed` (1 row) succeeds; post-state `completed = 1, scheduled = remaining`.

---

## 9. Versioning Verification

Confirms append-only immutable versioning (PD-VER-01/02/03, WK-DB-002/006):

- RPC call #1 → `workout_plans.current_version = 1`, `workout_plan_versions = 1`.
- RPC call #2 → `current_version = 2`, `workout_plan_versions = 2` (each generation = a new version; aggregate upserted on `owner_id`, `latest_version` cache refreshed).
- Immutability: authenticated `UPDATE`/`DELETE` on `workout_plan_versions` → ✅ **denied** (`permission denied`); both version rows remain intact. Versions are written exclusively by the SECURITY DEFINER RPC.

---

## 10. Generated Types Verification

- `scripts/gen-types.sh` regenerated `packages/types/src/database.ts` from the live schema.
- Present: `exercises`, `workout_templates`, `workout_plans`, `workout_plan_versions`, `workout_sessions` (Row/Insert/Update + Relationships) and `fn_generate_workout_plan_v1` (Args: `p_plan`, `p_snapshot`, `p_generator_id`, `p_sessions`; Returns `workout_plans`).
- `pnpm typecheck` (8/8) compiles consuming the regenerated types; hand-written domain contracts in `@fitness/types` remain the camelCase source of truth (generated types are the DB row shapes).

---

## 11. Deviations

1. **Reference data placed in a forward-only migration (`0004`), not `supabase/seed.sql`.** The catalog and templates are production **reference/lookup data** that must exist identically in every environment; `seed.sql` is dev-only (applied on `db reset`). This follows standard Supabase practice and is consistent with the spec's intent that catalog/templates be "authored as reference seed data (migration)" (§29). Minor, deliberate.
2. **`workout_sessions` INSERT is not granted to `authenticated`.** The spec §17.2 prose listed "(SELECT/INSERT/UPDATE)", but the authoritative v2.1.0 refinement WK-DB-007 requires sessions be created **only** at generation. Direct INSERT is therefore withheld (creation flows only through the SECURITY DEFINER RPC); SELECT + UPDATE (completion) are granted. This strengthens, and is consistent with, the refined spec.
3. **§16.8 split-by-frequency×experience table and cardio/deload ⚠ parameters not encoded in config.** These are consumed by the Phase 2 rule engines (SplitSelectionEngine, RecoveryEngine) and involve hybrid split arrangements ("PPL + UL", "×2") whose representation is an engine concern; encoding them now would pre-commit an interpretation. The clean, unambiguous numeric tables (`VOLUME_BY_EXPERIENCE`, `GOAL_PRESCRIPTIONS`, `INTENSITY_CAPS`) are included. No product behavior invented.
4. **Base templates seeded (3), not the full frequency matrix.** Phase 1 seeds the three canonical, unambiguous splits (full body / upper-lower / PPL). Hybrid-frequency templates and their selection are Phase 2 (SplitSelectionEngine).

No deviation changes architecture, ADRs, or Product Decisions.

---

## 12. Risks

| #   | Risk                                                                                                                   | Severity | Mitigation                                                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **Contraindication tags are conservative ⚠ placeholders** pending medical sign-off (PD-EL-04/MS-01)                    | Medium   | Tags use the exact `condition:*`/`injury:*` vocabulary from Packet 003 so the Phase 2 SafetyEngine mapping is identity; values are flagged ⚠ and gate production, not the build |
| R2  | **Base template slot compositions are v1** standard-practice defaults                                                  | Low–Med  | Structure follows approved taxonomy; VolumeEngine (Phase 2) resolves `setCount`; templates are expandable reference data                                                        |
| R3  | **Catalog coverage for exotic equipment combinations** may leave some slots thin (e.g., bodyweight-only vertical_pull) | Low      | ExerciseSelectionEngine (Phase 2) already specifies empty-slot drop + record; catalog expandable                                                                                |
| R4  | **⚠ methodology values** (intensity caps, cardio/deload params) still pending sign-off                                 | Medium   | Encoded as conservative approved defaults; clearly marked; do not block structural Phase 2                                                                                      |
| R5  | **Movement-pattern taxonomy has no arm/calf isolation pattern**                                                        | Low      | Arm isolations mapped to nearest push/pull pattern; calves trained via compounds; documented                                                                                    |

---

## 13. Future Packet Impact

- **Phase 2 (this packet):** consumes every Phase 1 contract — engines read `@fitness/config` tables + catalog/templates; services call `fn_generate_workout_plan_v1`; the `WorkoutGenerator`/`SafetyContext` seams are ready.
- **Packet 005 (Nutrition):** may read `WorkoutPlan`/`WorkoutPlanVersion` (training days/cardio); contracts stable and additive.
- **Packet 007 (AI Coach):** the `WorkoutGenerator` seam (`@fitness/types`) is the swap point; an `AiWorkoutGenerator` must still persist via the same RPC and honor safety.
- **Packet 008 (Analytics):** `workout_plan_versions` + `workout_sessions` are the adherence/volume sources; minimal session capture (PD-AN-01) is forward-compatible (richer per-set logging = additive migration).
- **Backward compatibility:** `FitnessProfile` consumed unchanged (PD-PZ-01); all additions are additive; no breaking changes.

---

## 14. Outstanding Work

- **Phase 2 (not started, not approved):** rule engines (Eligibility, Safety pre-pass + enforcement, SplitSelection, ExerciseSelection, Volume, Intensity, Progression, Recovery, WorkoutQuality, Warmup), `DeterministicWorkoutGenerator`, repositories, `WorkoutService`, API routes (§24), volume-distribution algorithm implementation, deterministic generation + snapshot tests.
- **Phase 3:** web UI (generate/view/follow/history + disclaimer/a11y); add `/workouts` to `PROTECTED_ROUTES`.
- **⚠ Sign-offs gating production (not the build):** medical contraindication mappings (PD-EL-04/MS-01), exact intensity caps (PD-INT-02), clearance policy confirmation (PD-MS-02), disclaimer legal copy (PD-MS-04), cardio/deload parameters (PD-WM-05/DL-01).
- **Test toolchain sign-off (§9.4-O / §35):** Vitest/Playwright confirmation before Phase 2 engine unit tests.

---

## 15. Recommendation for Phase 2

The data foundation is complete, verified, and reproducible. **Recommend proceeding to Phase 2 (Rule Engines + Backend), pending manual architecture review and explicit approval**, in this order:

1. Confirm the **Vitest** toolchain (engines are table-driven pure functions — unit tests are the core quality gate).
2. Implement the **pure rule engines** first (one file + tests each), then `DeterministicWorkoutGenerator`, honoring the **Safety Context pre-pass → late enforcement** ordering (§12) and the **deterministic Volume Distribution** algorithm (§16.5).
3. Add repositories → `WorkoutService` → API routes, persisting via `fn_generate_workout_plan_v1`.
4. Land determinism snapshot tests (WK-TEST-004) against Appendix B Examples 1–5.

Phase 2 must remain **web-only**, deterministic, AI-free, and must not modify ADRs, Product Decisions, or prior packets.

---

**Phase 1 complete. Stopping as instructed. No commit, no tag. Awaiting manual architecture review before any Phase 2 work.**
