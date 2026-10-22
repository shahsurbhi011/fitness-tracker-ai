# Packet 004 — Phase 2 Implementation Report

| Field            | Value                                                              |
| ---------------- | ------------------------------------------------------------------ |
| Packet           | 004 — Workout Engine                                               |
| Phase            | 2 — Rule Engines, Generation Pipeline, Services, Repositories, API |
| Spec             | `implementation/packets/004_Workout_Engine.md` v2.1.0              |
| Plan             | `implementation/reviews/Packet_004_Phase_2_Implementation_Plan.md` |
| Status           | Complete — Awaiting manual architecture review                     |
| Date             | 2026-07-01                                                         |
| Engineer / Agent | Claude Code                                                        |
| Platform         | Web only (Web-First); contracts cross-platform                     |

---

## 1. Executive Summary

Phase 2 implements the **deterministic workout generation engine** and its full server-side surface on top of the Phase 1 data foundation. It delivers the nine modular rule engines plus the supporting `WarmupEngine`, the `DeterministicWorkoutGenerator` that composes them through an **immutable, copy-on-write `WorkoutGenerationContext`**, the three RLS-scoped repositories, the `WorkoutService` orchestrator, atomic persistence via `fn_generate_workout_plan_v1`, and the seven `/api/v1` route handlers (§24).

Every approved implementation rule holds: engines are **pure** (no I/O, no DB, no logging, no API calls, no wall-clock, no randomness) — enforced mechanically by a determinism ESLint guard scoped to `workout/engines/**`; the context is **immutable** (frozen, copy-on-write); generation consumes **only** `FitnessProfile` (never `AssessmentAnswers`); the **Safety Context pre-pass** feeds selection/intensity and the **late Safety enforcement pass** is authoritative and non-overridable; versioning is append-only/immutable; the `WorkoutGenerator` seam is preserved for Packet 007. The approved review decisions are all honoured — current context architecture kept, no new input abstractions, existing template catalog kept, **deterministic nearest-template fallback** implemented, **Vitest** adopted as the official framework.

Verification is fully green: `pnpm lint` (8/8), `pnpm typecheck` (8/8), `pnpm test` (**53/53** Vitest), `pnpm build` (1/1, all 7 routes registered). **No web/mobile UI, AI, analytics, notifications, accessibility, or performance hardening** were implemented — all correctly deferred.

---

## 2. Scope Implemented

| Approved scope item         | Delivered                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Rule Engine implementation  | 9 engines + `WarmupEngine` + shared predicates, all pure & unit-tested               |
| WorkoutGenerationService    | `WorkoutService` (generate/latest/history/sessions/complete/exercises)               |
| Repository Layer            | `ExerciseRepository`, `WorkoutPlanRepository`, `WorkoutSessionRepository`            |
| Service Layer               | `DeterministicWorkoutGenerator` + `WorkoutService`, wired in `buildServices`         |
| RPC orchestration           | `fn_generate_workout_plan_v1` invoked with plan + snapshot + sessions                |
| API Routes                  | 7 endpoints (`WK-API-001…007`) via `withApi`, standard envelope, shared Zod          |
| Workout generation pipeline | §12 order via the immutable context (pre-pass → … → enforce → progression → quality) |

**Not implemented (correctly out of scope):** Web UI, Mobile, AI, Analytics, Notifications, Accessibility, Performance hardening, final release-gate testing, deployment.

---

## 3. Files Created

**Shared config (modified — additive):** `packages/config/src/workout.ts` — `SPLIT_SELECTION` table + `frequencyBand()`, `PROGRESSION_RIR_STEP_PER_WEEK`, `DELOAD`, `CARDIO_DEFAULTS`, `WARMUP_DEFAULTS`, `WORKOUT_DISCLAIMER_ID` (⚠ values flagged).

**Rule engines (`apps/web/src/server/workout/engines/`):**
`predicates.ts`, `eligibility-rule-engine.ts`, `safety-rule-engine.ts`, `split-selection-engine.ts`, `volume-engine.ts`, `recovery-engine.ts`, `exercise-selection-engine.ts`, `intensity-engine.ts`, `progression-engine.ts`, `warmup-engine.ts`, `workout-quality-engine.ts`.

**Generator + context (`apps/web/src/server/workout/`):**
`types.ts` (internal engine/context types), `context.ts` (immutable copy-on-write helpers), `deterministic-workout-generator.ts`.

**Repositories (`apps/web/src/server/repositories/`):**
`exercise-repository.ts`, `workout-plan-repository.ts`, `workout-session-repository.ts`.

**Service (`apps/web/src/server/services/`):** `workout-service.ts`.

**API routes (`apps/web/src/app/api/v1/`):**
`workouts/plan/generate/route.ts`, `workouts/plan/latest/route.ts`, `workouts/plan/[id]/route.ts`, `workouts/plan/history/route.ts`, `workouts/sessions/route.ts`, `workouts/sessions/[id]/complete/route.ts`, `exercises/route.ts`.

**Tests (`apps/web/src/server/workout/__tests__/`):**
`fixtures.ts` + `eligibility-rule-engine.test.ts`, `safety-rule-engine.test.ts`, `split-selection-engine.test.ts`, `volume-engine.test.ts`, `recovery-engine.test.ts`, `exercise-selection-engine.test.ts`, `intensity-engine.test.ts`, `progression-engine.test.ts`, `workout-quality-engine.test.ts`, `deterministic-workout-generator.test.ts`, `workout-service.test.ts`.

**Tooling:** `apps/web/vitest.config.ts`, this report.

## 4. Files Modified

| File                                    | Change                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `apps/web/src/server/services/index.ts` | Register the repositories, generator, and `WorkoutService` in `buildServices`                           |
| `apps/web/eslint.config.mjs`            | Determinism guard for `src/server/workout/engines/**` (bans `Date`/`Date.now`/`new Date`/`Math.random`) |
| `apps/web/package.json`                 | `test` script + `vitest` devDependency                                                                  |
| `package.json` (root)                   | `test` script (`turbo run test`)                                                                        |
| `turbo.json`                            | `test` task                                                                                             |
| `pnpm-lock.yaml`                        | Vitest install                                                                                          |

No ADRs, architecture docs, PRD, design, foundation, Product Decisions, the Packet 004 spec, prior packets/reports, database migrations, or `middleware.ts` were modified. No mobile code changed.

---

## 5. Verification Results

| Check                          | Command          | Result                                                    |
| ------------------------------ | ---------------- | --------------------------------------------------------- |
| Lint (incl. determinism guard) | `pnpm lint`      | ✅ 8/8, zero errors, zero warnings                        |
| Typecheck                      | `pnpm typecheck` | ✅ 8/8 (strict + `noUncheckedIndexedAccess`)              |
| Unit/Integration tests         | `pnpm test`      | ✅ **53 passed / 53** across 11 files                     |
| Build                          | `pnpm build`     | ✅ 1/1; all 7 workout routes emitted as dynamic functions |

Deferred mobile (Expo) app remains type-clean and compilable; no mobile features added.

---

## 6. Rule Engine Verification

All engines are pure functions with co-located intent and table-/case-driven tests:

- **EligibilityRuleEngine** (6 tests) — no-profile → ineligible; clearance routes not blocks; freq 0 → 3; empty equipment → bodyweight; deterministic.
- **SafetyRuleEngine** (6 tests) — pre-pass forces `low` cap on clearance, sorts excluded tags; enforce removes excluded exercises, raises RIR to the cap floor, emits summary + disclaimer.
- **SplitSelectionEngine** (6 tests) — §16.8 matrix, **nearest-template fallback** (advanced×3 → U/L with 3 effective days; freq 1 → full body, 1 day), throws on empty catalog, deterministic.
- **VolumeEngine** (5 tests) — weekly volume within the experience cap, raised toward the band minimum, every slot ≥ 1 set, scales with experience, deterministic.
- **RecoveryEngine** (5 tests) — deload week for ≥4-week mesocycle, rest day at 6-day frequency, spacing feasibility for full body.
- **ExerciseSelectionEngine** (5 tests) — equipment-feasible only, empty-slot drop recorded, never selects a safety-excluded exercise, cardio blocks for fat-loss, deterministic.
- **IntensityEngine** (4 tests) — goal reps/rest, moderate floor RIR ≥ 2, **low cap wins** (RIR ≥ 3 even for hypertrophy), RIR-only (no absolute loads).
- **ProgressionEngine** (4 tests) — full mesocycle, deload reduction, caps preserved, deterministic.
- **WorkoutQualityEngine** (3 tests) — passes valid plan, flags safety violation (defense in depth), flags empty day.

**Determinism guard:** the ESLint override on `workout/engines/**` bans wall-clock/randomness and passes clean (no engine uses them).

---

## 7. Pipeline & Generator Verification

`DeterministicWorkoutGenerator` (5 tests) composes the §12 order through the immutable context and is verified for:

- **Full mesocycle output** — 4 weeks, generatorId `deterministic@1`, goal propagated.
- **Determinism (WK-TEST-004)** — identical inputs ⇒ deep-equal `WorkoutPlanVersion`.
- **Safety override (WK-TEST-003, Appendix B Example 5 shape)** — advanced + clearance + hypertension/back contraindications ⇒ `appliedIntensityLevel = low`, every `targetRIR ≥ 3`, and excluded movements (barbell deadlift / overhead press) absent from all weeks.
- **Cardio inclusion** for endurance goals; **warm-up/cooldown** on every day.

Context immutability is guaranteed by `Object.freeze` + copy-on-write (`createContext`/`withContext`); each field is written once (or transformed 6→7→8 / 9→10), `dropped` is append-only.

---

## 8. Service, Repository & RPC Verification

- **WorkoutService** (4 tests, fakes + real generator): `generate()` loads profile → eligibility → split selection → generation → persists; **materializes one session per training day × week** (intermediate×4 ⇒ 4 days × 4 weeks = **16 sessions** asserted in the RPC args); missing assessment ⇒ **`NOT_FOUND`**; `getSessions` scopes to the current plan; `completeSession` transitions status.
- **RPC orchestration:** `WorkoutPlanRepository.generate` calls `fn_generate_workout_plan_v1(p_plan, p_snapshot, p_generator_id, p_sessions)`; the service derives `p_sessions` from the generated schedule and overlays the DB-assigned version/timestamp onto the returned snapshot. Postgres error codes mapped (`42501`→FORBIDDEN, `P0002`→NOT_FOUND, `23505`→CONFLICT).
- **RPC + RLS + versioning + session materialization** were verified end-to-end against the live stack in **Phase 1** (owner-only, immutable versions, sessions created only via the RPC as `scheduled`, cross-user isolation). The RPC contract is unchanged in Phase 2; the exact arguments the repository sends are asserted by the service test. Live full-stack API tests (running server + real auth session) belong to the later dedicated testing phase and are intentionally **out of Phase 2 scope**.

---

## 9. API Verification

All seven endpoints build and register as dynamic route handlers, each wrapped by `withApi` (auth + standard envelope + error mapping):

| Endpoint                                  | Method | Notes                                                                    |
| ----------------------------------------- | ------ | ------------------------------------------------------------------------ |
| `/api/v1/workouts/plan/generate`          | POST   | 201 + `{ plan, version }`; manual regeneration only                      |
| `/api/v1/workouts/plan/latest`            | GET    | cached latest version (no regeneration on read)                          |
| `/api/v1/workouts/plan/[id]`              | GET    | owned plan; static `latest`/`history`/`generate` resolve before `[id]`   |
| `/api/v1/workouts/plan/history`           | GET    | cursor pagination (version)                                              |
| `/api/v1/workouts/sessions?week=`         | GET    | validated `week` ≥ 0                                                     |
| `/api/v1/workouts/sessions/[id]/complete` | POST   | `?status=completed\|skipped` (default completed)                         |
| `/api/v1/exercises`                       | GET    | shared `exerciseListQuerySchema` (muscle/equipment/pattern/limit/cursor) |

Handlers contain **no business logic** (ADR-002); all logic lives in the service/engines.

---

## 10. Determinism & Safety Guarantees

- **Determinism:** engines are pure and side-effect-free; the ESLint guard mechanically blocks `Date`/`Math.random`; the generator emits placeholder `version: 0`/`createdAt: ''` (DB assigns the real values) so output is byte-stable — asserted by deep-equal snapshot tests.
- **Safety non-overridable:** the late `enforceSafety` pass re-applies exclusions + the intensity cap over selection/intensity; `WorkoutQualityEngine` independently re-checks (defense in depth). The intensity **cap always wins** (verified). Clearance deterministically forces `low`.

---

## 11. Deviations

1. **Eligibility + SplitSelection run in `WorkoutService` (boundary), not inside the generator** — the §24-faithful arrangement approved as Reconciliation R-1. The Phase 1 `WorkoutGenerationInput` (single `template`) is unchanged (approved: no new input abstractions); both remain discrete pure engines. Logical §12 order preserved (Safety pre-pass/Volume are profile/template-only).
2. **`enforceSafety` drops leaked violations rather than re-selecting** — selection already filters via the SafetyContext, so enforcement is the authoritative net (drop + record). No unsafe exercise can ship; simpler and fully deterministic. Documented; matches WK-SAFE-001.
3. **VolumeEngine uses primary-target (`targetMuscles[0]`) accounting**, nudging template base sets into the band — a clean, deterministic realization of §16.5 that avoids high single-slot counts. Weekly-cap invariant enforced; QualityEngine re-checks.
4. **`SafetyService`/`ProgressionService` wrappers not built** — no second consumer (YAGNI, as flagged in the plan); the pure engines are already independently testable/reusable.
5. **`⚠` values remain conservative placeholders** (contraindication mappings, intensity caps, cardio/deload params, warm-up content, disclaimer copy) — gate production, not the build.

No deviation changes architecture, ADRs, Product Decisions, or the pipeline design.

---

## 12. Risks

| #   | Risk                                                                                           | Severity | Mitigation                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| R1  | ⚠ medical/legal/safety values are placeholders                                                 | Medium   | Clearly flagged; structural build correct; values gate production                                                  |
| R2  | VolumeEngine primary-target model may under-serve multi-muscle slots                           | Low      | Within band/cap; QualityEngine flags; refine when values are signed off                                            |
| R3  | Live full-stack API path (server + auth) not exercised in Phase 2                              | Low–Med  | RPC/RLS/versioning/sessions proven in Phase 1; service asserts exact RPC args; full e2e is the later testing phase |
| R4  | Nearest-template fallback may schedule fewer days than requested (e.g., freq 5 on a 4-day U/L) | Low      | Deterministic and documented; resolved by adding templates later (data-only)                                       |
| R5  | Vitest suite is pure (no live DB)                                                              | Low      | Intentional (fast/deterministic); DB behavior covered by Phase 1 psql regression                                   |

---

## 13. Future Packet Impact

- **Packet 005 (Nutrition):** may read `WorkoutPlan`/`WorkoutPlanVersion` (training days/cardio); contracts stable.
- **Packet 006/007 (AI):** the `WorkoutGenerator` seam is the swap point; an `AiWorkoutGenerator` must persist via the same RPC and **honour the non-overridable safety enforcement**. `WorkoutService` needs no change to adopt it (single constructor dependency).
- **Packet 008 (Analytics):** `workout_plan_versions` + `workout_sessions` are the adherence/volume sources; session capture is forward-compatible.
- **No breaking changes;** `FitnessProfile` consumed unchanged (PD-PZ-01).

---

## 14. Outstanding Work

- **Phase 3 (not started, not approved):** web UI (generate/view/follow/history + disclaimer), add `/workouts` to `PROTECTED_ROUTES`, accessibility, loading/empty/error states.
- **Dedicated testing phase:** live full-stack API/e2e tests (running server + real auth), performance benchmarking (§34).
- **⚠ Sign-offs gating production:** contraindication mappings (PD-EL-04/MS-01), intensity cap values (PD-INT-02), clearance policy (PD-MS-02), disclaimer legal copy (PD-MS-04), cardio/deload params (PD-WM-05/DL-01).
- **Optional data:** additional templates to complete the §16.8 frequency matrix (removes nearest-template day reduction) — additive seed migration.

---

## 15. Recommendation for Phase 3

The deterministic engine, services, repositories, RPC orchestration, and API are complete, verified, and green. **Recommend proceeding to Phase 3 (Web UI), pending manual architecture review and explicit approval.** Suggested sequence: add `/workouts` route protection → plan overview + generate/regenerate → weekly view (sets×reps×rest×RIR, warm-up/cooldown, cardio, deload marker) → session view + complete → history (`useInfiniteQuery`) → disclaimer/low-intensity surfacing, all on the existing shadcn/ui + TanStack Query stack against these APIs. Phase 3 must remain web-only and must not modify ADRs, Product Decisions, the engines, or prior packets.

---

**Phase 2 complete. Stopping as instructed. No commit, no tag. Awaiting manual architecture review before any Phase 3 work.**
