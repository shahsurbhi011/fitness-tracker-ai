# Packet 004 — Phase 2 Implementation Plan

| Field          | Value                                                                           |
| -------------- | ------------------------------------------------------------------------------- |
| Packet         | 004 — Workout Engine                                                            |
| Phase          | 2 — Rule Engines, Generation Pipeline, Services, Repositories, API              |
| Document type  | Engineering Implementation Plan (planning only — no code)                       |
| Spec of record | `implementation/packets/004_Workout_Engine.md` v2.1.0                           |
| Depends on     | Phase 1 (data layer, shared contracts, reference catalog) — complete & verified |
| Platform       | **Web only** (Web-First); contracts remain cross-platform                       |
| Status         | Draft for architecture review — **implementation NOT approved**                 |
| Date           | 2026-07-01                                                                      |
| Author         | Claude Code                                                                     |

> This document specifies **how** Phase 2 will be built. It introduces **no new product behaviour**, changes **no Product Decisions**, does **not** alter Packet 004 architecture, and does **not** redesign the pipeline. It elaborates the already-approved design at implementation resolution. Where the approved artifacts leave a mechanical gap, it is called out explicitly as an **open reconciliation** for the review to resolve, never silently invented.

---

# 1. Executive Summary

Phase 2 implements the **deterministic workout generation engine** on top of the Phase 1 data foundation. It delivers the nine modular rule engines (plus the supporting `WarmupEngine`), the `DeterministicWorkoutGenerator` that composes them via an immutable `WorkoutGenerationContext`, the repository layer, the `WorkoutService` orchestration, atomic persistence through `fn_generate_workout_plan_v1`, and the seven `/api/v1` route handlers defined in §24.

The guiding constraints are unchanged and non-negotiable: consume **only** `FitnessProfile` (never `AssessmentAnswers`); generation is **deterministic** (no AI, no randomness, no wall-clock inside engines); engines are **pure, single-responsibility, independently tested modules**; the **Safety Context pre-pass** feeds selection/intensity while the **late Safety enforcement pass** is authoritative and non-overridable; plan versioning is **append-only and immutable**; all data access is **RLS-first** and business logic never lives in route handlers (ADR-002).

Phase 2 ends at a fully server-side, API-complete, test-backed generation capability. **No web/mobile UI, AI, analytics, notifications, accessibility, performance hardening, final test sign-off, or deployment** are in scope.

---

# 2. Scope

## 2.1 In scope (exactly)

1. **Rule engines** — `EligibilityRuleEngine`, `SafetyRuleEngine` (pre-pass + enforcement), `SplitSelectionEngine`, `VolumeEngine`, `RecoveryEngine`, `ExerciseSelectionEngine`, `IntensityEngine`, `ProgressionEngine`, `WorkoutQualityEngine`, plus supporting `WarmupEngine`. Each a pure function with unit tests.
2. **Workout generation pipeline** — `DeterministicWorkoutGenerator` implementing the `WorkoutGenerator` seam, orchestrating engines in the §12 order via an immutable `WorkoutGenerationContext`.
3. **`WorkoutGenerationService`** — the service-layer orchestrator (load profile → eligibility → generate → persist → return).
4. **Repository layer** — `WorkoutPlanRepository`, `ExerciseRepository`, `WorkoutSessionRepository` (RLS-scoped, thin, snake↔camel mapping).
5. **Service layer wiring** — composition into the existing `buildServices` container; reuse of `AssessmentService.getLatest()` for the profile.
6. **RPC orchestration** — calling `fn_generate_workout_plan_v1(p_plan, p_snapshot, p_generator_id, p_sessions)` for atomic version + session materialization.
7. **API routes** — the seven endpoints of §24 (`WK-API-001…007`) under `/api/v1/workouts/*` and `/api/v1/exercises`, via `withApi`, standard envelope, shared Zod validation.
8. **Engine-consumed shared config additions** — additive constants the engines require that were intentionally deferred from Phase 1 (§16.8 split-selection table, cardio/deload/warmup/disclaimer defaults). Values flagged `⚠` remain conservative placeholders (gate production, not the build).

## 2.2 Explicitly NOT in scope

- Web UI, mobile UI (Web-First; deferred).
- AI / LLM generation (Packet 007), AI infra (Packet 006).
- Analytics / adherence dashboards (Packet 008), notifications (ADR-008).
- Accessibility work, performance hardening/benchmarking.
- Final QA sign-off / release validation, production deployment.
- Any change to ADRs, architecture docs, PRD, design, foundation, Product Decisions, or prior packets/reports.
- Extending the `FitnessProfile` contract (PD-PZ-01).

---

# 3. Rule Engine Architecture

**Common contract (all engines — §16.2).** Each engine is a pure function `(input) => output`: no I/O, no DB/HTTP, no `Date.now()`/`Math.random()`, deterministic, stable tie-breaks (sort by `slug`/index), independently unit-tested. Engines never read `AssessmentAnswers`. Engines receive already-loaded data (profile, catalog, template) as plain arguments — they never fetch. Recommended location: `apps/web/src/server/workout/engines/*` (web-only per Web-First; contracts stay in `@fitness/*`). An enforced lint guard (`no-restricted-globals`/`no-restricted-syntax` for `Date`/`Math.random`) is scoped to `engines/**` to mechanically protect determinism.

Pipeline order of record (§12, v2.1.0): **1** Eligibility → **2** Safety pre-pass → **3** SplitSelection → **4** Volume → **5** Recovery → **6** ExerciseSelection → **7** Intensity → **8** Safety enforce → **9** Progression → **10** WorkoutQuality.

> **Reconciliation R-1 (see §11):** §24 states the **service** runs Eligibility before invoking the generator; the Phase 1 `WorkoutGenerationInput` type is `{ profile, catalog, template }` (single template). Two mechanical options exist for where Eligibility and SplitSelection execute (service boundary vs. inside the generator). This plan adopts the **§24-faithful** arrangement: `WorkoutService` runs `EligibilityRuleEngine` (gate) and `SplitSelectionEngine` (to resolve the single `template`) at the composition boundary, then `DeterministicWorkoutGenerator` runs steps 2, 4–10. Both engines remain discrete pure modules and the logical order is preserved (Safety pre-pass and Volume depend only on profile/template, so template pre-selection is order-neutral). No type or architecture change is required. The review may instead approve an additive `templates: WorkoutTemplate[]` field on the seam input to move SplitSelection inside the generator; this plan does not assume that change.

## 3.1 EligibilityRuleEngine (§23)

- **Responsibility.** Decide whether a plan may be generated (deterministic, profile-only).
- **Inputs.** `FitnessProfile` (post-defaults).
- **Outputs.** `EligibilityResult { eligible: boolean; reason?: 'no_profile'; routeToClearance: boolean; appliedDefaults: string[] }`.
- **Dependencies.** `@fitness/config` defaults (PD-PZ-02); none on other engines.
- **Invariants.** No profile ⇒ ineligible (`WK-ELIG-001`). `requiresMedicalClearance === true` ⇒ eligible but `routeToClearance = true` (not blocked — `WK-ELIG-002`, PD-MS-02=B). `trainingFrequencyPerWeek === 0` ⇒ eligible, default to 3, recorded in `appliedDefaults` (PD-PZ-02).
- **Failure conditions.** Returns `eligible=false` (not an exception) — the **service** maps this to `NOT_FOUND` (§9). Never throws for business ineligibility.

## 3.2 SafetyRuleEngine (§22) — two entry points

The single engine module exposes **two pure functions**: `buildContext` (pre-pass) and `enforce` (late authoritative pass).

### 3.2a `buildContext` — Safety pre-pass (pipeline step 2)

- **Responsibility.** Derive an immutable `SafetyContext` from the profile so downstream engines filter correctly.
- **Inputs.** `FitnessProfile` (`contraindications`, `requiresMedicalClearance`, `recommendedIntensity`).
- **Outputs.** `SafetyContext { excludedTags: string[]; excludedPatterns: MovementPattern[]; intensityCap: RecommendedIntensity; requiresClearance: boolean }` (Phase 1 type).
- **Dependencies.** A `CONTRAINDICATION_RULES` map in `@fitness/config` (⚠ medical): profile `condition:*`/`injury:*` → excluded tags/patterns. Conservative defaults ship. `INTENSITY_CAPS` (Phase 1). Clearance ⇒ `intensityCap = 'low'`.
- **Invariants.** Pure; **produces no plan mutations**; `excludedTags` use the exact Packet 003 vocabulary (`condition:*`/`injury:*`), so exercise-tag matching is set intersection. Clearance forces `intensityCap = 'low'` regardless of `recommendedIntensity`.
- **Failure conditions.** None (total function). Unknown contraindication strings resolve to "no known exclusion" and are passed through unchanged (surfaced later by QualityEngine only if they caused an empty plan).

### 3.2b `enforce` — Safety enforcement (pipeline step 8, authoritative)

- **Responsibility.** Re-apply exclusions and the intensity cap to the **assembled** base plan; produce the `PlanSafetySummary`.
- **Inputs.** The assembled base-week `PlanDay[]` (post-selection + intensity), `SafetyContext`, catalog (for safe re-selection fallback), profile.
- **Outputs.** Enforced `PlanDay[]` + `PlanSafetySummary { requiresMedicalClearance, appliedIntensityLevel, excludedContraindications, disclaimerId }`.
- **Dependencies.** `ExerciseSelectionEngine` (re-selection helper) for substitution; `INTENSITY_CAPS`; `DISCLAIMER_ID` constant (⚠ legal placeholder).
- **Invariants (`WK-SAFE-001/002`, `WK-PIPE-002`).** No prescription may reference an exercise whose tags intersect `excludedTags` or whose pattern ∈ `excludedPatterns`; every `targetRIR ≥ intensityCap.minRIR`; failure sets disallowed when cap so dictates; the pass may **only tighten**, never relax, the pre-pass result. Output is authoritative over steps 6–7; only ProgressionEngine (step 9) may act afterward and must preserve these caps.
- **Failure conditions.** If a contraindicated exercise cannot be safely substituted, the slot is dropped and recorded (never ship an unsafe exercise); a fully un-fillable safe day is flagged to QualityEngine. Never throws for content reasons.

## 3.3 SplitSelectionEngine (§16.3, §16.8)

- **Responsibility.** Map `(trainingFrequencyPerWeek, experienceLevel)` → `SplitType` + base `WorkoutTemplate`.
- **Inputs.** `FitnessProfile` (frequency, experience), the available `WorkoutTemplate[]` (loaded by the service).
- **Outputs.** `{ splitType: SplitType; template: WorkoutTemplate }`.
- **Dependencies.** `SPLIT_SELECTION` table in `@fitness/config` (faithful encoding of §16.8), `MAX_TRAINING_DAYS`.
- **Invariants.** Effective training days capped at 6 (`WK-REC-002` boundary). Deterministic: for a `(freq, experience)` with no exact template, select the **nearest lower available frequency** template of the mapped split, tie-broken by `slug` (see Reconciliation R-2 — template-catalog completeness).
- **Failure conditions.** No template resolvable at all ⇒ throws `INTERNAL_ERROR`-class generator error (should be impossible given the seeded base set; guarded by QualityEngine + tests).

## 3.4 VolumeEngine (§16.5 — deterministic Volume Distribution)

- **Responsibility.** Assign weekly sets per muscle group and distribute them across the template's training days (the §16.5 six-step algorithm).
- **Inputs.** Selected `WorkoutTemplate`, `FitnessProfile.experienceLevel`, the recovery layout (eligible days per muscle — from RecoveryEngine, step 5) _or_ the template day/slot structure. See ordering note below.
- **Outputs.** A `VolumePlan`: per-muscle `weeklyTarget` (clamped to the experience cap) and a resolved `setCount` per template slot per day.
- **Dependencies.** `VOLUME_BY_EXPERIENCE` (Phase 1).
- **Invariants (`WK-VOL-001`).** Even split with deterministic remainder placement (extra set to the first `rem` days in `dayIndex` order); per-slot allocation compound/primary-first then accessory (stable by slot index); summed weekly sets per muscle never exceed the experience cap; residual that cannot be placed within cap/spacing is dropped and recorded. Identical inputs ⇒ identical `setCount`s.
- **Failure conditions.** None thrown; unplaceable volume is recorded for QualityEngine.
- **Ordering note.** §12 lists Volume (4) before Recovery (5), but distribution "honoring recovery spacing" needs the day layout. Implementation: Volume computes **per-muscle weekly targets** (step 4) first; the **per-day distribution** consumes the RecoveryEngine layout (step 5). This is an internal two-phase split of the same engine, preserving §12 numbering and the §16.5 algorithm — not a reorder.

## 3.5 RecoveryEngine (§20, §21)

- **Responsibility.** Lay out the training week (which day indices train, rest days), enforce ≥48h/muscle spacing, mark the deload week.
- **Inputs.** `FitnessProfile` (frequency), selected template (muscle-per-day map), `MESOCYCLE_WEEKS`.
- **Outputs.** `RecoveryLayout { trainingDayIndices: number[]; restDayCount: number; muscleSpacingOk: boolean; spacingAdjustments: [...]; deloadWeekIndex: number | null }`.
- **Dependencies.** `MESOCYCLE_WEEKS`, `MAX_TRAINING_DAYS`, deload params (⚠ config).
- **Invariants (`WK-REC-001/002`, `WK-DL-001`).** ≥48h between sessions targeting the same muscle; ≥1 rest day when frequency ≥ 6; a deload week present for ≥4-week plans (default week 4) with reduced volume/higher RIR. Deterministic layout by `dayIndex`.
- **Failure conditions.** None thrown; spacing that cannot be satisfied triggers deterministic volume reduction on the later day (fed back to Volume) and is recorded.

## 3.6 ExerciseSelectionEngine (§16.4)

- **Responsibility.** Fill each template slot from the catalog; substitution; add cardio blocks.
- **Inputs.** Template days/slots (+ resolved `setCount`), full `Exercise[]` catalog, `FitnessProfile` (equipment, location, goal), `SafetyContext` (exclusions).
- **Outputs.** Base-week `PlanDay[]` populated with chosen exercises per slot; `cardio: CardioPrescription[]` for endurance/fat-loss; a record of dropped/empty slots.
- **Dependencies.** `SafetyContext`; goal→cardio params (⚠ config); no other engine (a shared `selectForSlot` helper is reused by SafetyEngine re-selection).
- **Invariants (`WK-EQ-001`, `WK-SAFE-001` input side).** `equipment ⊆ availableEquipment` (bodyweight always allowed; `full_gym` ⇒ all); excluded tags/patterns filtered out; match `movementPattern` + `targetMuscles` + `role` (compound for primary); deterministic order `(difficulty ≤ experience, compound-first, slug asc)`; substitution = re-selection within the same pattern/muscle; empty slots **dropped and recorded**, never fatal.
- **Failure conditions.** Never throws for content; an all-empty day is flagged to QualityEngine.

## 3.7 IntensityEngine (§16.6)

- **Responsibility.** Assign reps/rest/**RIR** per goal × experience and apply the `SafetyContext.intensityCap`.
- **Inputs.** Base-week `PlanDay[]` (with sets), `FitnessProfile` (goal, experience), `SafetyContext.intensityCap`.
- **Outputs.** `PlanDay[]` with each `ExercisePrescription` carrying `repRange`, `restSeconds`, `targetRIR`.
- **Dependencies.** `GOAL_PRESCRIPTIONS`, `INTENSITY_CAPS` (Phase 1).
- **Invariants (`WK-INT-001`, PD-PR-02).** Loads are **never absolute** (RIR-based). **Cap precedence:** where the cap and goal table conflict, the **cap wins** (e.g. `low` raises the RIR floor to ≥3 even for hypertrophy). Deterministic.
- **Failure conditions.** None thrown.

## 3.8 ProgressionEngine (§19)

- **Responsibility.** Expand the validated base week into the mesocycle (`PlanWeek[]`) using double progression, week-based triggers, with the deload week applied.
- **Inputs.** Enforced base-week `PlanDay[]`, `RecoveryLayout.deloadWeekIndex`, `MESOCYCLE_WEEKS`, `SafetyContext` (caps to preserve).
- **Outputs.** `PlanWeek[]` (each `weekIndex`, `isDeload`, `days`).
- **Dependencies.** `MESOCYCLE_WEEKS`; deload params (⚠ config).
- **Invariants (`WK-PROG-001/002/003`).** Double progression (advance within rep range, then reduce target RIR at the top of range); week N applies the Nth step; **never exceeds intensity caps**; deload week reduces volume/raises RIR. Deterministic; runs **after** Safety enforcement and must preserve its caps.
- **Failure conditions.** None thrown.

## 3.9 WorkoutQualityEngine (§16.7)

- **Responsibility.** Validate the assembled `PlanWeek[]` before persistence; deterministic bounded repair or flag.
- **Inputs.** `PlanWeek[]`, `SafetyContext`, `FitnessProfile`, catalog, `VOLUME_BY_EXPERIENCE` bands.
- **Outputs.** `QualityReport { ok: boolean; repaired: boolean; issues: QualityIssue[] }` + the (possibly repaired) `PlanWeek[]`.
- **Dependencies.** `ExerciseSelectionEngine` (re-selection during repair), volume bands.
- **Invariants (`WK-QUAL-001`).** No empty training day; weekly volume per trained muscle within the experience band; no active safety exclusion violated (defense-in-depth re-check of §22); all exercises equipment-feasible; ≥48h spacing intact; rep/rest/RIR within caps. **Repair is bounded** (fixed max passes, stable order); if still invalid it records issues and returns the plan **flagged** (never silently ship invalid; never infinite-loop).
- **Failure conditions.** Unrepairable ⇒ returns `ok=false` with issues (service decides — see §4.4). A hard internal fault (e.g., contract violation) ⇒ throws `INTERNAL_ERROR`.

## 3.10 WarmupEngine (supporting — PD-WM-04)

- **Responsibility.** Produce generic `warmup: string[]` / `cooldown: string[]` per day.
- **Inputs.** `PlanDay` movement patterns (to pick generic mobility lines), profile (low-intensity flag).
- **Outputs.** Two string arrays attached to each `PlanDay`.
- **Dependencies.** `WARMUP_DEFAULTS` static constant (⚠ content) in `@fitness/config`.
- **Invariants.** Generic, deterministic, text-only (no media — PD-EL-05).
- **Failure conditions.** None.

---

# 4. WorkoutGenerationService (orchestration)

## 4.1 Placement & shape

`DeterministicWorkoutGenerator` (`apps/web/src/server/workout/deterministic-workout-generator.ts`) implements the Phase 1 `WorkoutGenerator` seam (`generate(input) => WorkoutPlanVersion`). It is **pure** (no I/O): it receives `{ profile, catalog, template }` and returns a `WorkoutPlanVersion`. All fetching/persistence is done by `WorkoutService` (§7). The generator is the only place the engines are composed.

## 4.2 Execution sequence (per §12, given Reconciliation R-1)

Service-boundary (in `WorkoutService.generate`, before the generator):

1. Load latest `FitnessProfile` via `AssessmentService.getLatest()`.
2. Apply PD-PZ-02 defaults; run **EligibilityRuleEngine**. If ineligible → `NOT_FOUND` (no generator call).
3. Load `Exercise[]` catalog + `WorkoutTemplate[]` via repositories.
4. Run **SplitSelectionEngine** → resolve `template`; call `generator.generate({ profile, catalog, template })`.

Inside `DeterministicWorkoutGenerator.generate` (pure), threading the immutable context:

- **Step 2** SafetyRuleEngine.buildContext → `context.safety`
- **Step 4a** VolumeEngine (weekly targets) → `context.volumeTargets`
- **Step 5** RecoveryEngine → `context.layout` (deload marker, spacing)
- **Step 4b** VolumeEngine (per-day distribution using layout) → `context.volumePlan`
- **Step 6** ExerciseSelectionEngine → `context.baseDays` (+ dropped-slot record)
- **Step 7** IntensityEngine → `context.baseDays` (prescriptions)
- **Step 8** SafetyRuleEngine.enforce → `context.baseDays` (authoritative) + `context.safetySummary`
- **Step 9** ProgressionEngine → `context.schedule` (PlanWeek[]) + WarmupEngine applied per day
- **Step 10** WorkoutQualityEngine → `context.schedule` (repaired/flagged) + `context.quality`
- **Assemble** → `WorkoutPlanVersion { version:0 placeholder, generatorId: WORKOUT_GENERATOR_ID, goal, splitType, weeks, schedule, safety }` (final `version` is assigned by the RPC).

## 4.3 Immutable WorkoutGenerationContext

The context is a frozen object threaded step to step. Each step returns a **new** context (`{ ...prev, field }`), never mutating in place (`Object.freeze` in dev). The generator holds the only reference; engines never see or mutate it — they receive plain slices and return plain values. Full field spec in §5.

## 4.4 Failure handling

- **Business ineligibility** (no profile): handled at the service before generation → `NOT_FOUND`.
- **Content shortfalls** (empty slots, unplaceable volume, un-substitutable exclusions): recorded, never thrown; QualityEngine may repair; the plan is returned **flagged** if unrepairable. Per §32 the flagged plan is still persisted (the user gets a plan; issues are logged), unless a hard invariant is violated.
- **Hard faults** (contract violation, no resolvable template, malformed catalog): throw a typed generator error → mapped by the service to `INTERNAL_ERROR` (500); **nothing is persisted** (RPC not called).
- **Determinism guarantee:** identical inputs ⇒ identical `WorkoutPlanVersion` (excluding DB-assigned `version`/timestamps), asserted by snapshot tests (§10).

---

# 5. WorkoutGenerationContext

A single immutable TypeScript type (`apps/web/src/server/workout/context.ts`) owned exclusively by `DeterministicWorkoutGenerator`. Not persisted, not exported to routes. Copy-on-write; frozen in development.

| Field           | Type                                         | Set by (writer)                                    | Read by                                                    | Lifecycle                               |
| --------------- | -------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| `profile`       | `FitnessProfile`                             | init (service)                                     | all engines                                                | immutable for run                       |
| `catalog`       | `Exercise[]`                                 | init (service)                                     | Selection, Safety.enforce, Quality                         | immutable                               |
| `template`      | `WorkoutTemplate`                            | init (SplitSelection at boundary)                  | Volume, Recovery, Selection                                | immutable                               |
| `safety`        | `SafetyContext`                              | Safety.buildContext (step 2)                       | Selection, Intensity, Safety.enforce, Progression, Quality | write-once                              |
| `volumeTargets` | `Record<MuscleGroup, {weeklyTarget:number}>` | Volume step 4a                                     | Volume 4b, Quality                                         | write-once                              |
| `layout`        | `RecoveryLayout`                             | Recovery step 5                                    | Volume 4b, Progression, Quality                            | write-once                              |
| `volumePlan`    | per-slot `setCount` map                      | Volume step 4b                                     | Selection, Quality                                         | write-once                              |
| `baseDays`      | `PlanDay[]` (base week)                      | Selection (6) → Intensity (7) → Safety.enforce (8) | Progression, Quality                                       | rewritten by 6→7→8 (each a new context) |
| `safetySummary` | `PlanSafetySummary`                          | Safety.enforce (8)                                 | assembly, Quality                                          | write-once                              |
| `schedule`      | `PlanWeek[]`                                 | Progression (9) → Quality (10)                     | assembly                                                   | rewritten by 9→10                       |
| `quality`       | `QualityReport`                              | Quality (10)                                       | service (logging/flagging)                                 | write-once                              |
| `dropped`       | `DroppedSlotRecord[]`                        | Selection, Safety.enforce, Volume                  | Quality, service (logging)                                 | append-only list                        |

**Ownership.** The generator constructs, threads, and discards the context within one `generate()` call. **No engine retains or mutates it.** **Write discipline.** Each field is written by exactly one pipeline step (except `baseDays`/`schedule`, which are transformed in sequence, and `dropped`, an append log). A step may only read fields written by earlier steps — enforced by construction order and covered by tests. This write-once/read-earlier rule is what makes the pipeline auditable and the output deterministic.

---

# 6. Repository Layer

Location `apps/web/src/server/repositories/*` (mirrors Packet 002/003). Thin: map snake_case ↔ camelCase, no business logic, map Postgres errors to `ApiException` (`42501`→FORBIDDEN, `P0002`→NOT_FOUND, `23505`→CONFLICT). All use the RLS-scoped request client (owner scoping enforced by RLS + `current_profile_id()`; repositories never filter by owner themselves).

## 6.1 ExerciseRepository (reference reads)

- `list(filter: ExerciseListQuery): { items: Exercise[]; nextCursor: string | null }` — catalog browse (`WK-API-007`), cursor pagination (default 20 / max 100), filters by muscle/equipment/pattern via the GIN-indexed columns.
- `getAll(): Exercise[]` — full catalog snapshot for generation (≈55 rows; single query).
- **RLS.** `exercises` is authenticated read-only; no ownership dimension.

## 6.2 WorkoutPlanRepository (aggregate + versions)

- `getOwnPlan(): WorkoutPlan | null` — the caller's single active plan (RLS-scoped).
- `getById(id): WorkoutPlan | null` — owned plan by id (RLS returns null cross-user → `NOT_FOUND`).
- `getLatestVersion(): WorkoutPlanVersion | null` — from the cached `latest_version` JSONB (no regeneration on read — WK-NFR-004).
- `listVersions(limit, cursor): { items: WorkoutPlanVersion[]; nextCursor }` — history from `workout_plan_versions`, `created_at desc`.
- `generate(plan, snapshot, generatorId, sessions): WorkoutPlan` — thin wrapper over `fn_generate_workout_plan_v1` (§8).
- **RLS.** `workout_plans` owner-only CRUD; `workout_plan_versions` owner SELECT only (writes via RPC).

## 6.3 WorkoutSessionRepository (sessions)

- `listForWeek(planId, weekIndex): WorkoutSession[]` — RLS-scoped, ordered by `day_index`.
- `complete(id, status: 'completed'|'skipped'): WorkoutSession` — owner UPDATE of status + `completed_at`; returns updated row; missing/cross-user → `NOT_FOUND`; illegal transition (already terminal) → `CONFLICT`.
- **RLS.** `workout_sessions` owner SELECT + UPDATE; **no INSERT** (materialized only by the RPC — WK-DB-007).

## 6.4 Transaction boundaries

- Reads are single statements. The **only multi-write transaction** is `fn_generate_workout_plan_v1` (server-side, atomic). `complete` is a single-row UPDATE (atomic). No cross-repository transactions in application code (ADR-004: atomicity lives in RPCs).

---

# 7. Service Layer

Location `apps/web/src/server/services/*`. Composed in the existing `buildServices` container (extends Packet 002/003) and consumed by routes via `withApi`'s injected `services`.

## 7.1 WorkoutService (orchestrator)

Interface:

- `generate(): { plan: WorkoutPlan; version: WorkoutPlanVersion }` — full flow (§4.2); throws `NOT_FOUND` (ineligible), `INTERNAL_ERROR` (hard fault).
- `getLatest(): { plan: WorkoutPlan; version: WorkoutPlanVersion }` — `NOT_FOUND` if none.
- `getPlanById(id): { plan: WorkoutPlan }`.
- `getHistory(limit, cursor): { versions; nextCursor }`.
- `getSessions(weekIndex): { sessions }`.
- `completeSession(id, status): { session }`.
- `listExercises(filter): { exercises; nextCursor }`.

## 7.2 DeterministicWorkoutGenerator

Implements `WorkoutGenerator` (§4); pure; composes the engines; injected into `WorkoutService`. Swappable for Packet 007's `AiWorkoutGenerator` without touching `WorkoutService` (PD-AI-01) — the seam is the single constructor dependency.

## 7.3 Composition / dependency graph

```
buildServices(requestClient)
├─ AssessmentService (existing) ──────────────┐  (profile source: getLatest)
├─ ExerciseRepository(requestClient)          │
├─ WorkoutPlanRepository(requestClient)       │
├─ WorkoutSessionRepository(requestClient)    │
├─ DeterministicWorkoutGenerator(             │
│     engines: pure, no deps)                 │
└─ WorkoutService(                            │
      assessmentService, ◄────────────────────┘
      exerciseRepo, planRepo, sessionRepo,
      generator)
```

Engines are pure functions imported directly (no instances/DI needed); only the generator is injected so it can be swapped. `SafetyService`/`ProgressionService` wrappers from §27 are **not** built in Phase 2 (no second consumer — YAGNI; the engines are already independently testable). Flagged in §11 as a deliberate, spec-noted omission.

---

# 8. RPC Integration

## 8.1 Call site

`WorkoutPlanRepository.generate` calls `fn_generate_workout_plan_v1(p_plan, p_snapshot, p_generator_id, p_sessions)` (Phase 1). Arguments assembled by `WorkoutService` after generation:

- `p_plan` = aggregate JSON `{ goal, splitType, weeks, profileVersionRef }` (from the version + `profile.profileVersion`).
- `p_snapshot` = the full `WorkoutPlanVersion` (schedule + safety summary + `generatorId`).
- `p_generator_id` = `WORKOUT_GENERATOR_ID` (`'deterministic@1'`).
- `p_sessions` = `[{ weekIndex, dayIndex }]` for **every training day across every week** of the schedule (rest days excluded), derived deterministically from `schedule`.

## 8.2 Transaction flow (atomic, server-side)

Upsert aggregate on `owner_id` → increment `current_version` → append immutable `workout_plan_versions` row → materialize `workout_sessions` (all `scheduled`) for the new version → return the `workout_plans` row. Ownership is inherent (`current_profile_id()`); prior versions and their sessions are never mutated.

## 8.3 Error propagation

- RPC raises `42501` (no/again profile mismatch) → repository maps to `FORBIDDEN`; but note generation is only reached post-eligibility, so this is a defense-in-depth path.
- `23505` (unexpected uniqueness) → `CONFLICT`.
- Any RPC exception aborts the transaction (nothing persisted); repository rethrows as `ApiException`; the route's error middleware renders the standard envelope. The generator's pure output is discarded on persistence failure (no partial writes).

---

# 9. API Layer

All routes under `apps/web/src/app/api/v1/**`, using `withApi` (correlation → logging → validation → rate-limit → auth → handler → error), the standard `{success,data,meta}` envelope, shared Zod schemas (Phase 1), and RLS-scoped services. Auth required on every endpoint (anonymous → `UNAUTHORIZED`).

| ID         | Method | Path                               | Validation                           | Success `data`              | Errors                        |
| ---------- | ------ | ---------------------------------- | ------------------------------------ | --------------------------- | ----------------------------- |
| WK-API-001 | POST   | `/workouts/plan/generate`          | none (no body)                       | `{ plan, version }`         | 401, 404 (no assessment), 500 |
| WK-API-002 | GET    | `/workouts/plan/latest`            | —                                    | `{ plan, version }`         | 401, 404                      |
| WK-API-003 | GET    | `/workouts/plan/[id]`              | uuid param                           | `{ plan }`                  | 401, 404                      |
| WK-API-004 | GET    | `/workouts/plan/history`           | `workoutHistoryQuerySchema`          | `{ versions, nextCursor }`  | 401                           |
| WK-API-005 | GET    | `/workouts/sessions`               | `sessionsWeekQuerySchema` (`?week=`) | `{ sessions }`              | 401, 404                      |
| WK-API-006 | POST   | `/workouts/sessions/[id]/complete` | uuid param + `sessionCompleteSchema` | `{ session }`               | 401, 404, 409                 |
| WK-API-007 | GET    | `/exercises`                       | `exerciseListQuerySchema`            | `{ exercises, nextCursor }` | 401                           |

- **Request validation.** Query/param via the Phase 1 schemas; unknown fields rejected (`.strict()`); invalid → `VALIDATION_ERROR` (400/422). `generate` takes no body (manual regeneration only — PD-PZ-03).
- **Response contracts.** camelCase domain types from `@fitness/types`; pagination `nextCursor` per API Architecture §8 (default 20 / max 100).
- **Error mapping (§32).** no profile/plan → `NOT_FOUND` (404); unauth/expired → `UNAUTHORIZED`/`SESSION_EXPIRED` (401); cross-user/missing → `NOT_FOUND` (404, no disclosure); invalid input → `VALIDATION_ERROR`; already-terminal session → `CONFLICT` (409); hard fault → `INTERNAL_ERROR` (500). No sensitive health data in error bodies or logs (§33: counts/booleans only).
- **Authorization.** `withApi` auth + RLS; ownership verified in DB (RLS) and never trusted from the client.
- **Routing note.** Static segments (`generate`, `latest`, `history`) coexist with dynamic `[id]` under `/workouts/plan/*` — Next.js App Router resolves static before dynamic; verify no collision at build.

---

# 10. Testing Strategy

Framework: **Vitest** for unit/integration (pending §9.4-O sign-off — a prerequisite, see §11); live-stack integration smoke + psql regression as the fallback already used in Phase 1. Test data uses fixture `FitnessProfile`s and the seeded catalog.

| Component                         | Test type                | Focus                                                                                                     | Approx. count         |
| --------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------- | --------------------- |
| EligibilityRuleEngine             | unit (table-driven)      | no-profile, clearance routing, freq=0 default, missing-field defaults                                     | 6–8                   |
| SafetyRuleEngine.buildContext     | unit                     | tag/pattern mapping, clearance→low cap, cap derivation, unknown tags                                      | 8–10                  |
| SafetyRuleEngine.enforce          | unit                     | exclusion removal, cap tightening, substitution, un-substitutable drop, summary                           | 10–12                 |
| SplitSelectionEngine              | unit                     | full §16.8 matrix, cap-at-6, nearest-template fallback, ties                                              | 10–14                 |
| VolumeEngine                      | unit                     | band base, remainder placement, per-slot allocation, cap invariant, spacing trim                          | 10–14                 |
| RecoveryEngine                    | unit                     | ≥48h spacing, rest day at freq≥6, deload week, layout determinism                                         | 8–10                  |
| ExerciseSelectionEngine           | unit                     | equipment filter, full_gym, safety filter, substitution, empty-slot record, cardio                        | 12–16                 |
| IntensityEngine                   | unit                     | goal×experience table, cap precedence (low floor), RIR-only                                               | 8–10                  |
| ProgressionEngine                 | unit                     | double progression, week steps, deload, caps preserved                                                    | 8–10                  |
| WorkoutQualityEngine              | unit                     | each invariant, bounded repair, flag-when-unrepairable, no infinite loop                                  | 10–12                 |
| WarmupEngine                      | unit                     | generic output, determinism                                                                               | 3–4                   |
| DeterministicWorkoutGenerator     | unit/integration         | full pipeline on Appendix B Examples 1–5, **determinism snapshots** (WK-TEST-004), safety override (Ex.5) | 8–12                  |
| Repositories (×3)                 | integration (live stack) | mapping, RLS scoping, error mapping, pagination                                                           | 12–18                 |
| WorkoutService                    | integration              | generate→persist→latest, ineligible→404, regenerate→new version, session completion, cross-user           | 10–14                 |
| API routes (×7)                   | integration              | envelope, validation, auth, error mapping, ownership                                                      | 14–20                 |
| RLS/versioning/session regression | psql (parity w/ Phase 1) | owner-only, version immutability, materialization                                                         | reuse Phase 1 harness |

**Determinism regression (WK-TEST-004)** is the flagship: snapshot the generated `WorkoutPlanVersion` for the five Appendix B profiles and assert byte-stability across runs. **Safety tests (WK-TEST-003):** no excluded exercise ever appears; clearance ⇒ low caps; injected violation caught by enforce **and** Quality. Approximate total: **~150–200 tests**.

> Per scope, **final test sign-off / coverage gating** is a later phase; Phase 2 delivers the suites above and they must pass, but "final testing" as a release gate is out of scope.

---

# 11. Risks

## 11.1 Architectural / reconciliation

- **R-1 — Eligibility/SplitSelection placement & seam shape.** The Phase 1 `WorkoutGenerationInput` uses a single `template`; §24 runs Eligibility in the service. Resolution adopted (service runs Eligibility + SplitSelection, generator runs the rest) needs review sign-off, or approval of an additive `templates[]` seam field. **No architecture change assumed.**
- **R-2 — Template-catalog completeness.** Phase 1 seeded 3 base templates; §16.8 defines a full frequency matrix (incl. 5-day hybrids). Options: (a) deterministic **nearest-lower-frequency fallback** to existing templates (recommended, code-only), (b) additive seed migration `0005` to complete the matrix (reference data). Must be decided before SplitSelection is coded. Either is consistent; (a) keeps Phase 2 code-focused.
- **R-3 — ⚠ config values.** Contraindication mappings, intensity caps, cardio/deload params, warmup content, disclaimer copy remain placeholders pending medical/safety/legal sign-off. Structural build proceeds; values gate production (already the standing decision).

## 11.2 Implementation

- Volume distribution × recovery spacing coupling (the two-phase Volume/Recovery interplay) is the most intricate logic — mitigated by the explicit §16.5 algorithm and heavy unit tests.
- QualityEngine repair must be provably bounded (fixed passes) to avoid loops — enforced by design + a dedicated test.
- Contraindication tag vocabulary drift — mitigated by reusing Packet 003's exact `condition:*`/`injury:*` strings (verified in Phase 1 seed).

## 11.3 Performance (build-correctness only; hardening out of scope)

- Full-catalog load per generate is ~55 rows — negligible. Generation is pure/in-memory, expected well under the §34 target, but **benchmarking/hardening is explicitly out of scope** for Phase 2.

## 11.4 Testing

- **Vitest not yet signed off (§9.4-O)** — a hard prerequisite; without it, engine unit testing (the core quality mechanism) stalls. Fallback (live smoke + psql) cannot cover pure-function edge matrices well. **Recommend confirming Vitest before Phase 2 starts.**
- Determinism snapshots are brittle to intentional table changes — acceptable (snapshots are the point); document the update procedure.

---

# 12. Phase Breakdown

Recommended implementation order (each step: `pnpm lint`/`typecheck`/`build` green + its tests before proceeding). All within Phase 2; **no stop-for-approval between sub-steps unless a reconciliation (R-1/R-2) requires it**.

- **2.0 Prerequisites & config.** Confirm Vitest (§11.4); resolve R-1/R-2; add engine-consumed config (§16.8 split table, cardio/deload/warmup/disclaimer ⚠ defaults) + engine-scoped determinism lint guard. _Checkpoint:_ config typechecks; guard active.
- **2.1 Pure engines (bottom-up).** Implement + unit-test each engine in dependency order: Eligibility, Safety(buildContext), Volume, Recovery, SplitSelection, ExerciseSelection, Intensity, Safety(enforce), Progression, Warmup, Quality. _Checkpoint:_ all engine unit suites green.
- **2.2 Generator + context.** `WorkoutGenerationContext` + `DeterministicWorkoutGenerator`; wire the §12 pipeline; Appendix B determinism snapshots (WK-TEST-004) + safety tests (WK-TEST-003). _Checkpoint:_ deterministic full-pipeline output for Examples 1–5.
- **2.3 Repositories.** Three repositories + live-stack integration/RLS tests. _Checkpoint:_ mapping + RLS + error mapping verified.
- **2.4 Service + RPC.** `WorkoutService`, `buildServices` wiring, RPC assembly (`p_sessions` derivation), service integration tests (generate→persist→latest, regenerate, completion, cross-user). _Checkpoint:_ end-to-end generation persists atomically; versioning/session materialization confirmed.
- **2.5 API routes.** Seven handlers + integration tests (envelope, validation, auth, error mapping). _Checkpoint:_ all endpoints behave per §9; RLS regression re-run.
- **2.6 Phase report.** `implementation/reports/Packet_004_Phase_2_Report.md` (enterprise format) + full verification run.

---

# 13. Exit Criteria

Phase 2 is complete when all hold:

1. All nine engines + WarmupEngine implemented as pure, single-responsibility modules, each with passing unit tests; determinism lint guard active.
2. `DeterministicWorkoutGenerator` composes the §12 pipeline via the immutable context; identical inputs ⇒ identical `WorkoutPlanVersion` (WK-TEST-004 snapshots for Appendix B Examples 1–5 pass).
3. Safety: Safety-context pre-pass + late authoritative enforcement + Quality re-check verified; no excluded exercise can appear; clearance ⇒ low caps; safety non-overridable by later steps (WK-TEST-003).
4. Repositories/service/RPC deliver atomic append-only versioning + session materialization; RLS owner-only + version immutability regression passes (parity with Phase 1).
5. All seven API endpoints functional with standard envelope, shared Zod validation, correct error mapping and authorization.
6. `WorkoutService.generate` consumes **only** `FitnessProfile`; no `AssessmentAnswers` read anywhere; no AI, no randomness, no wall-clock in engines.
7. `pnpm lint` / `typecheck` / `build` all green; generated types unchanged (no schema change in Phase 2) or regenerated if `0005` template seed is approved.
8. `⚠` items remain clearly flagged placeholders (gate production, not this build).
9. Phase 2 report generated. **No UI, mobile, AI, analytics, notifications, a11y, perf hardening, final-test sign-off, or deployment** performed.

---

# 14. Deliverables

## 14.1 Source files (created)

Engines (`apps/web/src/server/workout/engines/`):

- `eligibility-rule-engine.ts`, `safety-rule-engine.ts`, `split-selection-engine.ts`, `volume-engine.ts`, `recovery-engine.ts`, `exercise-selection-engine.ts`, `intensity-engine.ts`, `progression-engine.ts`, `workout-quality-engine.ts`, `warmup-engine.ts` (+ a co-located `*.test.ts` for each).

Generator/context (`apps/web/src/server/workout/`):

- `context.ts` (`WorkoutGenerationContext` + builders), `deterministic-workout-generator.ts` (+ `.test.ts`), optional `engines/index.ts` barrel.

Repositories (`apps/web/src/server/repositories/`):

- `exercise-repository.ts`, `workout-plan-repository.ts`, `workout-session-repository.ts` (+ integration tests).

Services (`apps/web/src/server/services/`):

- `workout-service.ts` (+ integration tests).

API routes (`apps/web/src/app/api/v1/`):

- `workouts/plan/generate/route.ts`, `workouts/plan/latest/route.ts`, `workouts/plan/[id]/route.ts`, `workouts/plan/history/route.ts`, `workouts/sessions/route.ts`, `workouts/sessions/[id]/complete/route.ts`, `exercises/route.ts` (+ route tests).

Optional (only if R-2 option (b) approved):

- `supabase/migrations/0005_seed_workout_templates.sql` (additive hybrid-frequency templates) → regenerate `packages/types/src/database.ts`.

## 14.2 Modified files

- `apps/web/src/server/services/index.ts` (or equivalent `buildServices`) — register repositories, generator, `WorkoutService`.
- `packages/config/src/workout.ts` — additive engine constants (§16.8 split-selection table, cardio/deload/warmup/disclaimer ⚠ defaults, `CONTRAINDICATION_RULES`).
- `apps/web` ESLint config (or a scoped override) — determinism guard for `workout/engines/**`.
- `supabase/README.md` — only if `0005` is added (parity maintenance).

_Not modified:_ ADRs, architecture docs, PRD, design, foundation, Product Decisions, prior packets/reports, the Packet 004 spec, `middleware.ts` (page protection is Phase 3), mobile app.

## 14.3 Reports

- `implementation/reports/Packet_004_Phase_2_Report.md` (enterprise format: summary, scope, files created/modified, verification, engine/pipeline/RLS/versioning/session results, deviations, risks, future-packet impact, outstanding work, recommendation for Phase 3).

---

# 15. Recommendation

## 15.1 Readiness assessment

**Ready to implement**, conditional on resolving three items at review: **R-1** (Eligibility/SplitSelection placement / seam shape), **R-2** (template-catalog completeness — recommend deterministic nearest-frequency fallback, code-only), and **Vitest sign-off** (§9.4-O). The Phase 1 foundation (schema, RLS, RPC, contracts, catalog) is complete and verified; the spec (v2.1.0) fully specifies engine behaviour, the pipeline order, the volume algorithm, the safety two-pass model, and the API surface. No architectural gaps beyond the three flagged reconciliations.

## 15.2 Potential blockers

- Vitest not confirmed → blocks the engine unit-test strategy (highest-leverage quality gate).
- R-1/R-2 unresolved → SplitSelection and the generator seam cannot be coded unambiguously.
- `⚠` medical/legal values remain placeholders → **do not block Phase 2** (structural), but gate any production use.

## 15.3 Implementation estimate (relative, not a schedule)

- Config + reconciliations (2.0): small.
- Pure engines + tests (2.1): **largest** single block (nine engines, table-driven suites) — Volume/Recovery/Selection are the heaviest.
- Generator + determinism snapshots (2.2): medium.
- Repositories + service + RPC (2.3–2.4): medium (patterns well-established from Packet 002/003).
- API routes (2.5): small–medium (thin handlers over the service).
- Report (2.6): small.

Overall: a **medium-large** phase whose weight is concentrated in the pure engines and their determinism/safety test matrices — exactly where the modular architecture pays off, since each engine is built and proven in isolation before composition.

---

**End of Phase 2 Implementation Plan. Planning only — no code written, no files modified beyond creating this document. Phase 2 implementation remains NOT approved; awaiting architecture review and resolution of R-1, R-2, and the Vitest prerequisite.**
