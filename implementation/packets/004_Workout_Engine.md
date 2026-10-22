<!-- ============================================================= -->
<!-- 1. COVER PAGE                                                  -->
<!-- ============================================================= -->

# Packet 004 — Workout Engine

## Master Engineering Specification

| Attribute                      | Value                                                                     |
| ------------------------------ | ------------------------------------------------------------------------- |
| **Packet**                     | 004                                                                       |
| **Title**                      | Workout Engine                                                            |
| **Document Type**              | Master Engineering Specification                                          |
| **Version**                    | 2.1.0                                                                     |
| **Status**                     | Approved for Implementation                                               |
| **Classification**             | Core Platform — Deterministic Programming                                 |
| **Priority**                   | P0                                                                        |
| **Owner**                      | Platform Architecture                                                     |
| **Reviewers**                  | Engineering Lead, Web Lead, Safety/Medical (pending), Legal (pending)     |
| **Depends On**                 | Packet 001 (Bootstrap), Packet 002 (IAM), Packet 003 (Fitness Assessment) |
| **Platform Scope**             | **Web only** (per Web-First strategy); contracts defined cross-platform   |
| **Authoritative Requirements** | `implementation/reviews/Packet_004_Product_Decisions.md`                  |
| **Target Release**             | v0.4.0                                                                    |
| **Last Updated**               | 2026-07-01                                                                |

> **Governing constraints (non-negotiable):** consume **only** the `FitnessProfile` contract (never `AssessmentAnswers`); generation is **deterministic** (AI belongs to Packet 007); generation is composed of **modular rule engines**, not one monolithic service; safety is enforced server-side and is non-overridable; plan versioning is **append-only and immutable**.

---

<!-- ============================================================= -->
<!-- 2. REVISION HISTORY                                            -->
<!-- ============================================================= -->

# 2. Revision History

| Version | Date       | Author       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------- | ---------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0.0   | 2026-07-01 | Architecture | Initial specification                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2.0.0   | 2026-07-01 | Architecture | Restructured to the 41-section master format; incorporates finalized Product Decisions as authoritative; expands the modular Rule Engine architecture (Eligibility, Safety, SplitSelection, ExerciseSelection, Progression, Volume, Intensity, Recovery, WorkoutQuality)                                                                                                                                                                                                                                                                                                                                                               |
| 2.1.0   | 2026-07-01 | Architecture | Applied approved architectural refinements (analysis review): (1) added the Safety Context pre-pass before ExerciseSelection while keeping the late authoritative Safety enforcement pass; (2) defined `WorkoutSession` materialization at generation (`scheduled` → `completed`/`skipped`); (3) defined the deterministic Volume Distribution algorithm (VolumeEngine); (4) reused the existing `RecommendedIntensity` type instead of `IntensityLevel`; (5) clarified that reference tables (`exercises`, `workout_templates`) use RLS with authenticated read-only policies. No Product Decisions changed; no new product behavior. |

---

<!-- ============================================================= -->
<!-- 3. EXECUTIVE SUMMARY                                           -->
<!-- ============================================================= -->

# 3. Executive Summary

The Workout Engine converts a user's normalized `FitnessProfile` (produced by Packet 003) into a safe, personalized, versioned **Workout Plan**. It is fully **deterministic** and rule-based; AI-assisted generation is explicitly reserved for Packet 007. Generation is decomposed into **modular rule engines** (mandatory architectural rule), each with a single responsibility and independent tests, orchestrated by a swappable `WorkoutGenerator` seam so Packet 007 can later provide an AI generator without changing consumers.

The packet establishes: the canonical workout domain model (**Template → Plan → Session → History**), an **Exercise Library** (reference data), **append-only immutable plan versioning** (mirroring Fitness Assessment), profile-driven **safety** (contraindication exclusion + intensity reduction + clearance handling), **progression / recovery / deload** rules kept separate from generation, the web APIs, and the web experience to generate, follow, and review plans.

The approved Product Decisions (`Packet_004_Product_Decisions.md`) are **authoritative** and take precedence wherever this packet was previously ambiguous. Items that genuinely require medical, safety, or legal input (clinical contraindication mappings, exact intensity caps, clearance policy confirmation, disclaimer copy, cardio/deload parameters) are implemented **structurally** with conservative placeholders and explicitly marked **Requires Product Decision**; their _values_ gate production, not the structural build.

---

<!-- ============================================================= -->
<!-- 4. BUSINESS OBJECTIVES                                         -->
<!-- ============================================================= -->

# 4. Business Objectives

| ID    | Objective                                                    | Outcome                                                               |
| ----- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| BO-01 | Deliver personalized workout programming from the assessment | Converts assessment completion into tangible value                    |
| BO-02 | Keep programming safe and trustworthy                        | Reduces injury risk and liability exposure                            |
| BO-03 | Establish the workout data foundation                        | Unlocks Nutrition (005), AI Coach (007), Progress Analytics (008)     |
| BO-04 | Reproducible, explainable plans                              | Deterministic output builds user trust and supports support/debugging |
| BO-05 | Web MVP progress                                             | Advances the Web-First MVP toward production readiness                |

---

<!-- ============================================================= -->
<!-- 5. TECHNICAL OBJECTIVES                                        -->
<!-- ============================================================= -->

# 5. Technical Objectives

| ID    | Objective                                                            |
| ----- | -------------------------------------------------------------------- |
| TO-01 | Deterministic, pure generation (same inputs ⇒ identical plan)        |
| TO-02 | Modular rule engines (single-responsibility, independently testable) |
| TO-03 | Consume only the `FitnessProfile` contract                           |
| TO-04 | Append-only immutable versioning via a transactional RPC             |
| TO-05 | Server-enforced, non-overridable safety                              |
| TO-06 | Canonical `WorkoutPlan` cross-packet contract in `@fitness/types`    |
| TO-07 | Standard API envelope + `withApi` middleware + RLS-first data access |
| TO-08 | Swappable generator seam for Packet 007 (no AI in 004)               |
| TO-09 | Web-only implementation; shared contracts remain cross-platform      |

---

<!-- ============================================================= -->
<!-- 6. SCOPE                                                       -->
<!-- ============================================================= -->

# 6. Scope

- Exercise Library (reference catalog) + taxonomy (movement patterns, muscle groups).
- Deterministic plan generation via modular rule engines.
- Domain model: Workout Template, Workout Plan, Workout Session, Workout History.
- Eligibility, Safety, Progression, Recovery, Deload, Volume, Intensity rules.
- Append-only plan versioning + generation RPC.
- Web APIs (`/api/v1/workouts/*`, `/api/v1/exercises`).
- Web implementation (generate / view / follow / history / disclaimer).
- Shared package updates (types, config, validation).
- Unit (engine-level) + integration + safety + determinism tests; manual QA.

---

<!-- ============================================================= -->
<!-- 7. OUT OF SCOPE                                                -->
<!-- ============================================================= -->

# 7. Out of Scope

- AI-assisted generation (Packet 007) and AI infrastructure (Packet 006).
- Nutrition (005), Progress Analytics dashboards (008), Notifications (008/deferred).
- **Mobile UI** (deferred by Web-First; contracts remain cross-platform).
- Detailed per-set performance logging UI (only minimal session-completion capture, PD-AN-01).
- Recovery personalization from sleep/stress (PD-RC-02 — profile gap; out of scope).
- Extending the `FitnessProfile` contract (PD-PZ-01 = keep as-is).
- Absolute-load (kg) prescription (PD-PR-02 = RIR/self-selected).

---

<!-- ============================================================= -->
<!-- 8. DEPENDENCIES                                                -->
<!-- ============================================================= -->

# 8. Dependencies

| Dependency                                        | Role                                                                                                      |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `FitnessProfile` (`@fitness/types`, Packet 003)   | Sole personalization input (via `GET /api/v1/assessments/latest`)                                         |
| IAM (Packet 002)                                  | Auth/session, `profiles`, RLS helper `current_profile_id()`, `withApi`, standard envelope, `ApiErrorCode` |
| Supabase + migrations + generated types (ADR-004) | Persistence, RLS, atomic RPC                                                                              |
| `@fitness/config`                                 | Shared enums + methodology default tables                                                                 |
| `@fitness/types`                                  | Domain contracts + generated DB types                                                                     |
| `@fitness/validation`                             | Shared Zod request schemas                                                                                |
| `@fitness/utils`                                  | Envelope builders                                                                                         |
| TanStack Query (ADR-007)                          | Web server-state                                                                                          |
| shadcn/ui + Design System (ADR-003)               | Web UI primitives + tokens                                                                                |

---

<!-- ============================================================= -->
<!-- 9. ARCHITECTURE REFERENCES                                     -->
<!-- ============================================================= -->

# 9. Architecture References

- `AI_CONTEXT.md` — Web-First; consume shared packages; never invent requirements.
- `implementation/000_Engineering_Playbook.md` — §15 Implementation Sequencing (web-only 004+), packet workflow, DoD.
- `docs/architecture/02_System_Architecture.md` — monorepo topology, shared packages, backend responsibilities.
- `docs/architecture/04_Database_Architecture.md` — naming (snake_case plural), RLS, UUID, audit timestamps, indexing.
- `docs/architecture/06_API_Architecture.md` — `/api/v1`, standard envelope, error codes, pagination.
- `docs/architecture/07_AI_Architecture.md` — AI is provider-abstracted and **out of scope here** (Packet 007).
- `docs/design/03_Design_System.md` — mobile-first responsive, accessibility, component library, calm/guided UX.
- Packets 001/002/003 — bootstrap, IAM patterns, assessment + `FitnessProfile` contract + versioning pattern.
- `implementation/reviews/Packet_004_Product_Decisions.md` — **authoritative requirements** (see Appendix A).

---

<!-- ============================================================= -->
<!-- 10. ADR MAPPING                                               -->
<!-- ============================================================= -->

# 10. ADR Mapping

| ADR     | Title                    | Packet 004 compliance                                                                                                |
| ------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| ADR-001 | Monorepo Strategy        | Engines/services/repos under `apps/web/src/server/**`; contracts/enums in `packages/*`; apps never import each other |
| ADR-002 | Backend Architecture     | Route Handlers → service → repository → Supabase; handlers hold no business logic; mobile would consume the same API |
| ADR-003 | UI Strategy              | Web = shadcn/ui; mobile deferred; only tokens/types/validation shared                                                |
| ADR-004 | Data Access Strategy     | Supabase-first; SQL migrations; generated types; RLS; atomic ops via RPC; **no ORM**                                 |
| ADR-005 | AI Provider Strategy     | **Not used** in 004 (deterministic); generator seam prepared for 007                                                 |
| ADR-006 | Background AI Processing | Not used (generation synchronous & deterministic)                                                                    |
| ADR-007 | Data Fetching Strategy   | TanStack Query on web; shared Zod validation                                                                         |
| ADR-008 | Notification Strategy    | Not used                                                                                                             |

No ADR is modified by this packet (Web-First rule 7).

---

<!-- ============================================================= -->
<!-- 11. USER JOURNEY                                              -->
<!-- ============================================================= -->

# 11. User Journey

1. User completes and submits the Fitness Assessment (Packet 003) → a `FitnessProfile` exists.
2. User opens **Workouts** and requests a plan (**generate**).
3. The engine checks **eligibility**, then deterministically generates a safe, personalized plan.
4. User views the **weekly plan** (days, exercises, sets × reps × rest × RIR, warm-up/cooldown, cardio where applicable), with any **safety disclaimer / low-intensity** state clearly shown.
5. User follows a day's **session** and marks it complete.
6. User can **regenerate** (e.g., after a new assessment) → a new immutable **version**; older versions remain in **history**.
7. User reviews **history** (past plan versions).

Anonymous users cannot access any of the above (auth + RLS). Users without a submitted assessment are guided to complete it first.

---

<!-- ============================================================= -->
<!-- 12. WORKOUT GENERATION PIPELINE                               -->
<!-- ============================================================= -->

# 12. Workout Generation Pipeline

Generation is orchestrated by `DeterministicWorkoutGenerator` (implementing the `WorkoutGenerator` seam). Engines run in a fixed order. `SafetyRuleEngine` participates **twice**: an early **Safety Context pre-pass** (so downstream engines can filter correctly) and a **late authoritative enforcement pass** (so safety cannot be undone by any earlier step). **Safety enforcement runs late and is authoritative**; **WorkoutQuality validates last**.

```text
FitnessProfile (+ catalog snapshot + templates)
   │
1  EligibilityRuleEngine        → may HALT generation (returns ineligible reason)
2  SafetyRuleEngine (pre-pass)  → build immutable SafetyContext { excludedTags, excludedPatterns,
                                   intensityCap, requiresClearance } from the profile — no plan touched yet
3  SplitSelectionEngine         → split type + base template (freq × experience)
4  VolumeEngine                 → weekly sets per muscle group (experience caps) + deterministic distribution
5  RecoveryEngine               → weekly layout, ≥48h/muscle spacing, rest days, deload marking
6  ExerciseSelectionEngine      → fill slots from catalog (equipment filter + SafetyContext exclusions,
                                   substitution) + cardio blocks
7  IntensityEngine              → reps / rest / RIR per prescription (goal × experience) + SafetyContext cap
8  SafetyRuleEngine (enforce)   → final authoritative pass: re-exclude any contraindicated movement,
                                   enforce clearance, apply intensity cap (OVERRIDES 6–7)
9  ProgressionEngine            → expand base week across the mesocycle (double progression + deload weeks)
10 WorkoutQualityEngine         → validate assembled plan; deterministic repair or flag on failure
   │
WorkoutPlanDraft → persisted atomically as a new immutable version (RPC);
                   WorkoutSessions for the plan's weeks × days are materialized as 'scheduled' (§14, §17)
```

**Safety Context pre-pass (step 2):** `SafetyRuleEngine` derives a pure, immutable `SafetyContext` from `FitnessProfile` (`contraindications` → `excludedTags`/`excludedPatterns`; `requiresMedicalClearance` → `requiresClearance`; `recommendedIntensity` + clearance → `intensityCap`). Steps 6–7 consume this context so they never select or prescribe outside safe bounds. The pre-pass **produces no plan mutations** — it is advisory input. The late enforcement pass (step 8) is the **single source of truth**: it re-applies exclusions and caps to the assembled plan regardless of what earlier steps did, so a bug or future generator (Packet 007) cannot smuggle unsafe content past it. `WorkoutQualityEngine` (step 10) independently re-verifies (defense in depth).

**Pipeline requirements:** `WK-PIPE-001` engines execute in this order; `WK-PIPE-002` the late SafetyRuleEngine enforcement pass is authoritative and cannot be overridden by any later step except ProgressionEngine, which must preserve its caps; `WK-PIPE-003` WorkoutQualityEngine must pass before persistence; `WK-PIPE-004` the Safety Context pre-pass is pure and derives only from `FitnessProfile`, and the late enforcement pass must reproduce (never weaken) the pre-pass exclusions/caps.

---

<!-- ============================================================= -->
<!-- 13. FITNESSPROFILE CONSUMPTION                               -->
<!-- ============================================================= -->

# 13. FitnessProfile Consumption

The engine consumes **only** `FitnessProfile` (PD-PZ-01) and never `AssessmentAnswers` (`WK-FR-INPUT-001`).

| Profile field                             | Used by                             | Purpose                                       |
| ----------------------------------------- | ----------------------------------- | --------------------------------------------- |
| `experienceLevel`                         | Split, Volume, Intensity, Selection | split choice, volume caps, difficulty ceiling |
| `trainingFrequencyPerWeek`                | Split, Recovery                     | sessions/week, layout                         |
| `primaryGoal` / `secondaryGoals`          | Intensity, Selection, Cardio        | rep/rest schemes, cardio inclusion            |
| `availableEquipment` / `trainingLocation` | Selection                           | equipment filtering + substitution            |
| `recommendedIntensity`                    | Intensity, Safety                   | intensity caps                                |
| `requiresMedicalClearance`                | Eligibility, Safety                 | clearance path + low-intensity                |
| `contraindications`                       | Safety, Selection                   | exclusion of unsafe movements                 |
| `age`, `bmi`, `tdee`, `activityLevel`     | Cardio, quality                     | cardio guidance, sanity checks                |

**Contract gaps (documented, out of scope — PD-PZ-01/RC-02/SCH-01):** `preferredWorkoutDays`, `preferredWorkoutTime`, `preferredWorkoutDurationMin`, `sleepHoursPerNight`, `stressLevel`, raw `injuries`, and any strength baseline are **not** in `FitnessProfile`. Features needing them are out of scope; missing optional fields resolve to defaults (§25.4 / PD-PZ-02).

---

<!-- ============================================================= -->
<!-- 14. WORKOUT DOMAIN MODEL                                      -->
<!-- ============================================================= -->

# 14. Workout Domain Model

Canonical contracts in `@fitness/types` (the cross-packet interface). Four distinct concepts (rec #4):

- **WorkoutTemplate** — reusable blueprint of ordered slots (no user data).
- **WorkoutPlan** — user-assigned, generated program aggregate (one active/user; latest version cached).
- **WorkoutPlanVersion** — immutable snapshot of a fully-resolved plan.
- **WorkoutSession** — a single workout instance for one (week, day) of a version. **Materialized at generation time** (one row per training day across the plan's weeks), created with status `scheduled`, and later transitioning to `completed` or `skipped` (minimal completion capture — PD-AN-01).
- **WorkoutHistory** — the ordered set of versions + completed sessions.

```ts
export interface Exercise {
  id: string;
  slug: string;
  name: string;
  movementPattern: MovementPattern;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  mechanics: 'compound' | 'isolation';
  equipment: Equipment[]; // empty ⇒ bodyweight
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  isUnilateral: boolean;
  contraindicationTags: string[]; // align with FitnessProfile.contraindications
  instructions: string | null; // text only (no media in MVP — PD-EL-05)
}

export interface WorkoutTemplate {
  id: string;
  slug: string;
  name: string;
  splitType: SplitType;
  daysPerWeek: number;
  days: WorkoutTemplateDay[];
}
export interface WorkoutTemplateDay {
  dayIndex: number;
  label: string;
  slots: WorkoutSlot[];
}
export interface WorkoutSlot {
  movementPattern: MovementPattern;
  targetMuscles: MuscleGroup[];
  role: 'primary' | 'accessory';
  setCount: number; // resolved by VolumeEngine
}

export interface WorkoutPlan {
  id: string;
  status: 'active' | 'archived';
  currentVersion: number;
  goal: Goal;
  splitType: SplitType;
  weeks: number;
  profileVersionRef: string; // FitnessProfile.profileVersion used
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WorkoutPlanVersion {
  version: number;
  createdAt: string;
  generatorId: string; // "deterministic@1"
  goal: Goal;
  splitType: SplitType;
  weeks: number;
  schedule: PlanWeek[];
  safety: PlanSafetySummary;
}
export interface PlanWeek {
  weekIndex: number;
  isDeload: boolean;
  days: PlanDay[];
}
export interface PlanDay {
  dayIndex: number;
  label: string;
  exercises: ExercisePrescription[];
  cardio: CardioPrescription[];
  warmup: string[];
  cooldown: string[];
}
export interface ExercisePrescription {
  exerciseId: string;
  exerciseSlug: string;
  name: string; // snapshot for immutability
  sets: number;
  repRange: [number, number];
  restSeconds: number;
  targetRIR: number;
  notes?: string;
}
export interface CardioPrescription {
  modality: 'user_choice';
  minutes: number;
  intensity: 'easy' | 'moderate';
}
export interface PlanSafetySummary {
  requiresMedicalClearance: boolean;
  appliedIntensityLevel: RecommendedIntensity; // reuse Packet 003 type ('low'|'moderate'|'high')
  excludedContraindications: string[];
  disclaimerId: string;
}

// Safety Context — pure product of the pre-pass (§12 step 2); consumed by Selection/Intensity,
// re-applied by the late enforcement pass. Not persisted (advisory intermediate).
export interface SafetyContext {
  excludedTags: string[]; // matches Exercise.contraindicationTags / FitnessProfile.contraindications
  excludedPatterns: MovementPattern[];
  intensityCap: RecommendedIntensity; // reuse Packet 003 type
  requiresClearance: boolean;
}

export interface WorkoutSession {
  id: string;
  planId: string;
  planVersion: number;
  weekIndex: number;
  dayIndex: number;
  status: 'scheduled' | 'completed' | 'skipped';
  completedAt: string | null;
}

// Generator seam (PD-AI-01) — swap point for Packet 007
export interface WorkoutGenerationInput {
  profile: FitnessProfile;
  catalog: Exercise[];
  template: WorkoutTemplate;
}
export interface WorkoutGenerator {
  generate(input: WorkoutGenerationInput): WorkoutPlanVersion;
}
```

Requirements: `WK-DOM-001…006` (each model exists and is versioned/immutable where specified).

---

<!-- ============================================================= -->
<!-- 15. EXERCISE LIBRARY                                          -->
<!-- ============================================================= -->

# 15. Exercise Library

- **Source (PD-EL-01):** curated in-house seed (v1, ~50–150 exercises) covering all movement patterns × the assessment equipment enum; expandable; optional later import from an open dataset once licensing is verified.
- **Model (PD-EL-02):** as in §14 (`Exercise`).
- **Taxonomy (PD-EL-03):** movement patterns + muscle groups, both published in `@fitness/config`:
  - `MOVEMENT_PATTERNS`: squat, hinge, lunge, horizontal_push, vertical_push, horizontal_pull, vertical_pull, carry, core, cardio.
  - `MUSCLE_GROUPS`: chest, back, shoulders, biceps, triceps, quads, hamstrings, glutes, calves, core, full_body.
- **Contraindication tagging (PD-EL-04):** `contraindicationTags` per exercise; the concrete condition/injury → tag mappings are **Requires Product Decision (medical)** — conservative defaults ship (see §22).
- **Media (PD-EL-05):** none in MVP (text instructions only).
- **Storage:** reference table `exercises` (§17), readable by authenticated users; not user-writable.

Requirements: `WK-EL-001` catalog seeded & queryable; `WK-EL-002` every exercise has pattern + primary muscle + equipment + difficulty + tags.

---

<!-- ============================================================= -->
<!-- 16. RULE ENGINE ARCHITECTURE                                  -->
<!-- ============================================================= -->

# 16. Rule Engine Architecture

**Mandatory rule (PD-ENG-01):** workout generation is implemented as **modular rule engines**, not one monolithic service. Each engine is a **pure function** `(input) => output` — no I/O, no randomness, no wall-clock dependence — with its own unit tests. The `WorkoutGenerator` only orchestrates (§12).

## 16.1 Primary engines

| Engine                    | Responsibility                                                                               | Governing decisions               | Section  |
| ------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------- | -------- |
| `EligibilityRuleEngine`   | Determine whether a plan may be generated                                                    | PD-MS-02, PD-PZ-02                | §23      |
| `SafetyRuleEngine`        | Pre-pass: build `SafetyContext`; late pass: enforce exclusions/clearance/intensity reduction | PD-MS-01/02/03, PD-INT-02, rec #7 | §22      |
| `SplitSelectionEngine`    | Choose split + base template from freq × experience                                          | PD-WM-01                          | §16.3    |
| `ExerciseSelectionEngine` | Fill template slots from catalog; equipment filter; substitution; cardio                     | PD-WM-03, PD-EQ-01/02, PD-WM-05   | §16.4    |
| `ProgressionEngine`       | Expand base week across the mesocycle (double progression)                                   | PD-PR-01/03, PD-PER-01/02         | §19      |
| `VolumeEngine`            | Weekly set targets per muscle group                                                          | PD-VOL-01                         | §16.5    |
| `IntensityEngine`         | Reps/rest/RIR per goal × experience; apply caps                                              | PD-WM-02, PD-INT-01/02, PD-PR-02  | §16.6    |
| `RecoveryEngine`          | Weekly layout, ≥48h/muscle spacing, rest days, deload marking                                | PD-SCH-01, PD-RC-01, PD-DL-01     | §20, §21 |
| `WorkoutQualityEngine`    | Validate the assembled plan against quality invariants                                       | (new; supports rec #7)            | §16.7    |

Supporting: `WarmupEngine` (generic warm-up/cooldown — PD-WM-04). Cardio is produced by `ExerciseSelectionEngine` (PD-WM-05).

## 16.2 Common engine contract

- Deterministic (`WK-ENG-001`): identical inputs ⇒ identical outputs.
- No side effects, no DB/HTTP, no `Date.now()`/`Math.random()` (inject a clock/seed if ever required).
- Stable tie-breaks (e.g., sort by `slug`).
- Independently unit-tested (`WK-ENG-002`).

## 16.3 SplitSelectionEngine (PD-WM-01)

Maps `(trainingFrequencyPerWeek, experienceLevel)` → `SplitType` + base `WorkoutTemplate` using the §19.-adjacent table (see §16.8 default table). Caps effective training days at 6.

## 16.4 ExerciseSelectionEngine (PD-WM-03, PD-EQ-01/02, PD-WM-05)

Fills each slot from the catalog filtered by `equipment ⊆ availableEquipment` (bodyweight always allowed; `full_gym` ⇒ all) and by the **`SafetyContext` exclusions** from the pre-pass (§12 step 2 — `excludedTags`/`excludedPatterns`); matches `movementPattern` + `targetMuscles` + `role` (compound for primary). Deterministic ordering: (difficulty ≤ experience, compound-first, `slug` asc). **Substitution = re-selection** within the same pattern/muscle when a default is unavailable. Empty slots are dropped and recorded (never fail the whole plan). Adds cardio blocks for endurance/fat-loss goals (PD-WM-05, parameters §16.8 ⚠). The late SafetyRuleEngine enforcement pass (§12 step 8) re-verifies the result regardless of selection.

## 16.5 VolumeEngine (PD-VOL-01) — deterministic Volume Distribution

Assigns weekly sets per muscle group by experience (§16.8 band) and distributes them across the split's training days without violating recovery spacing or the experience cap. The distribution is a **pure, deterministic algorithm** (no randomness, stable tie-breaks):

1. **Target:** for each muscle group trained in the plan, `weeklyTarget` = the experience band's value (§16.8: beginner 8–10 → 8, novice 10–12 → 10, intermediate 12–16 → 12, advanced 16–20 → 16; use the **lower bound** as the deterministic base). `weeklyTarget` is clamped to the experience **cap** (upper bound of the band).
2. **Eligible days:** from `SplitSelectionEngine` + `RecoveryEngine`, determine the ordered set of training days (by `dayIndex` asc) whose slots target that muscle group. Let `d` = their count.
3. **Even split with remainder:** `base = floor(weeklyTarget / d)`; `rem = weeklyTarget mod d`. Assign `base` sets to every eligible day, then add **one extra set** to the first `rem` days in `dayIndex` order (deterministic remainder placement).
4. **Per-slot allocation:** within a day, sets are assigned to that day's matching slots in slot order (primary/compound slots first, then accessory), filling each slot up to a per-slot ceiling before spilling to the next; ties broken by slot index.
5. **Spacing guard:** if `RecoveryEngine` reports two eligible days < 48h apart for the same muscle, the later day's allocation is reduced first (in `dayIndex` order) until spacing is satisfied; removed sets are redistributed to earlier eligible days up to the cap, otherwise dropped and recorded.
6. **Cap invariant:** the summed weekly sets per muscle never exceed the experience cap; any residual that cannot be placed without breaching the cap or spacing is dropped and recorded (surfaced to `WorkoutQualityEngine`).

Identical inputs ⇒ identical per-slot `setCount` (`WK-VOL-001`, verified by determinism snapshots §35).

## 16.6 IntensityEngine (PD-WM-02, PD-INT-01/02, PD-PR-02)

Assigns reps/rest/**RIR** per goal × experience (§16.8 table). Loads are **never absolute** — RIR-based self-selected (PD-PR-02). Applies the `SafetyContext.intensityCap` from the pre-pass (derived from `recommendedIntensity` + clearance; §16.8 / §22.3 ⚠); when the cap and the goal table conflict, the **cap always wins** (e.g., a `low` cap raises the RIR floor to ≥3 even for a hypertrophy goal). The late SafetyRuleEngine pass re-applies the cap authoritatively (§12 step 8).

## 16.7 WorkoutQualityEngine (new)

Validates the assembled plan before persistence; deterministic repair or flag on failure. Invariants (`WK-QUAL-001…`):

- No training day is empty; every day has ≥1 exercise (or a valid cardio-only day for cardio goals).
- Weekly volume per trained muscle is within the experience target band (§16.8).
- No exercise violates an active safety exclusion (defense-in-depth re-check of §22).
- All exercises are performable with `availableEquipment`.
- Recovery spacing (≥48h/muscle) is not violated.
- Prescriptions have valid rep ranges, rest, and RIR within caps.
  On failure it attempts a deterministic repair (re-selection / volume trim); if unrepairable, it records a quality issue and the plan is still returned but flagged (never silently ship an invalid plan).

## 16.8 Methodology default tables (approved v1)

> Approved v1 defaults (standard training science). Safety/medical/legal-adjacent cells are marked **⚠ Requires Product Decision**.

**Split by frequency × experience (PD-WM-01):**

| Freq/wk | Beginner/Novice                     | Intermediate | Advanced          |
| ------: | ----------------------------------- | ------------ | ----------------- |
|     1–2 | Full Body                           | Full Body    | Full Body         |
|       3 | Full Body                           | Full Body    | Upper/Lower (+FB) |
|       4 | Upper/Lower                         | Upper/Lower  | Upper/Lower       |
|       5 | Upper/Lower (+FB)                   | PPL + UL     | PPL + UL          |
|       6 | PPL                                 | PPL ×2       | PPL ×2            |
|      7+ | Capped to 6 training days + ≥1 rest | same         | same              |

**Set/rep/rest/RIR + cardio by goal (PD-WM-02, PD-WM-05):**

| Goal              | Sets | Reps  | Rest     | RIR | Cardio    |
| ----------------- | ---: | ----- | -------- | --: | --------- |
| increase_strength |  3–5 | 3–6   | 2–4 min  | 1–2 | optional  |
| build_muscle      |  3–4 | 8–12  | 60–120 s | 1–3 | optional  |
| improve_endurance |  2–3 | 15–20 | 30–60 s  | 2–3 | 2–3×/wk ⚠ |
| lose_weight       |    3 | 10–15 | 45–75 s  | 2–3 | 2×/wk ⚠   |
| general_fitness   |    3 | 8–15  | 60–90 s  | 2–3 | optional  |
| maintain_health   |  2–3 | 8–15  | 60–90 s  |   3 | optional  |

**Weekly volume per muscle by experience (PD-VOL-01):** beginner 8–10 · novice 10–12 · intermediate 12–16 · advanced 16–20.

**Intensity caps by `recommendedIntensity` (PD-INT-02) ⚠ safety sign-off:** low ⇒ RIR ≥3, lower-range, no failure (auto-applied when clearance required) · moderate ⇒ RIR ≥2 · high ⇒ RIR ≥1, failure allowed on final set.

**Mesocycle:** 4 weeks (PD-PER-02); linear progression weeks 1–3; optional deload week 4 (PD-DL-01, cadence ⚠).

---

<!-- ============================================================= -->
<!-- 17. DATABASE DESIGN                                           -->
<!-- ============================================================= -->

# 17. Database Design

Migration `supabase/migrations/0003_create_workout_engine.sql`. UUID v4 default; reuses `current_profile_id()`; audit timestamps; generated types via `scripts/gen-types.sh`.

## 17.1 Reference tables (RLS enabled, authenticated read-only)

Reference tables carry no user data but **still enable RLS** (consistent with the Packet 002/003 "RLS on every `public` table" posture and the Supabase security advisor). Each enables RLS with a single **authenticated read policy** (`for select to authenticated using (true)`) and **no insert/update/delete policy** (so they are not user-writable; seeded via migration/service role only).

- **`exercises`** (PD-EL-01/02): `id uuid pk`, `slug text unique not null`, `name text not null`, `movement_pattern text not null`, `primary_muscles text[] not null`, `secondary_muscles text[] not null default '{}'`, `mechanics text not null`, `equipment text[] not null default '{}'`, `difficulty text not null`, `is_unilateral boolean not null default false`, `contraindication_tags text[] not null default '{}'`, `instructions text`, `created_at`, `updated_at`. Indexes: unique `slug`; GIN on `equipment`, `primary_muscles`, `contraindication_tags`; btree `movement_pattern`. **RLS enabled**; policy: `select` to `authenticated` (`using (true)`); grant `select` to `authenticated`.
- **`workout_templates`** (PD-WM-03): `id`, `slug unique`, `name`, `split_type`, `days_per_week int`, `definition jsonb not null`, timestamps. **RLS enabled**; policy: `select` to `authenticated` (`using (true)`); grant `select` to `authenticated`.

## 17.2 User-owned tables (RLS owner-only)

- **`workout_plans`** (PD-VER-01): `id`, `owner_id uuid not null unique references profiles(id) on delete cascade`, `status text not null default 'active' check (status in ('active','archived'))`, `current_version int not null default 0`, `goal text`, `split_type text`, `weeks int`, `profile_version_ref text`, `latest_version jsonb`, `created_at`, `updated_at`, `deleted_at`. One active plan/user (unique `owner_id`). Indexes: `status`, `updated_at`. `updated_at` trigger. RLS owner-only (SELECT/INSERT/UPDATE/DELETE via `owner_id = current_profile_id()`). Grants: select/insert/update/delete to `authenticated`.
- **`workout_plan_versions`** (PD-VER-01/03, immutable): `id`, `plan_id references workout_plans(id) on delete cascade`, `owner_id references profiles(id) on delete cascade`, `version int`, `snapshot jsonb not null`, `generator_id text not null`, `created_at`, unique `(plan_id, version)`. Index `(owner_id, created_at desc)`. RLS: owner **SELECT only**; inserts only via RPC. Grant `select` only.
- **`workout_sessions`** (PD-AN-01): `id`, `plan_id`, `owner_id references profiles(id)`, `plan_version int`, `week_index int`, `day_index int`, `status text default 'scheduled' check (status in ('scheduled','completed','skipped'))`, `completed_at timestamptz`, timestamps. **Materialized at generation** (one row per training day × week of the new version), created with `status='scheduled'`. Unique `(plan_id, plan_version, week_index, day_index)`. RLS owner-only (SELECT/INSERT/UPDATE). Index `(owner_id, plan_id, week_index, day_index)`.

## 17.3 Generation RPC (atomic versioning + session materialization)

`fn_generate_workout_plan_v1(p_plan jsonb, p_snapshot jsonb, p_generator_id text, p_sessions jsonb) returns workout_plans` — `security definer`; verifies ownership via `current_profile_id()`; upserts the aggregate; increments `current_version`; inserts an immutable version; updates `latest_version`; **inserts the scheduled `workout_sessions` for the new version** (from `p_sessions`, each `status='scheduled'`); all in **one transaction**. (Generation happens in the service; the RPC only persists atomically.) Requirement `WK-DB-006`.

- **Session lifecycle:** rows are **only** created here (at generation), start as `scheduled`, and transition to `completed` or `skipped` via `POST /api/v1/workouts/sessions/{id}/complete` (§24). Regeneration creates a new version with its own fresh scheduled sessions; prior versions' sessions remain unchanged (history).

## 17.4 Invariants

`WK-DB-001` one active plan/user · `WK-DB-002` versions immutable (no owner UPDATE/DELETE) · `WK-DB-003` reference tables not user-writable (RLS enabled, authenticated select only) · `WK-DB-004` RLS on all tables (user tables owner-only; reference tables authenticated-read) · `WK-DB-005` cascade from `profiles` · `WK-DB-006` atomic version creation + session materialization · `WK-DB-007` sessions created only at generation, starting `scheduled`.

---

<!-- ============================================================= -->
<!-- 18. WORKOUT VERSIONING                                        -->
<!-- ============================================================= -->

# 18. Workout Versioning (rec #5, PD-VER-01/02/03)

- **Append-only immutable** versions, mirroring Fitness Assessment (Packet 003).
- **Each generation/regeneration = a new version** (PD-VER-02); `current_version` increments; prior versions never mutated (RLS denies UPDATE/DELETE).
- The fully-resolved plan (exercises, prescriptions, safety summary, `generatorId`) is **snapshotted** into the version (PD-VER-03); templates/catalog may evolve without affecting existing versions.
- History = versions ordered desc; sessions reference `(planId, planVersion)`.
- Requirements `WK-VER-001…003`.

---

<!-- ============================================================= -->
<!-- 19. PROGRESSION RULES                                         -->
<!-- ============================================================= -->

# 19. Progression Rules (PD-PR-01/03, PD-PER-01/02) — `ProgressionEngine`

- **Model:** double progression — advance within the rep range first, then reduce target RIR (proxy for added load) once the top of the range is reached (PD-PR-01).
- **Triggers (v1):** time/week-based — week N applies the Nth progression step (PD-PR-03). Completion/performance-based progression is a Packet 008 upgrade.
- **Periodization:** linear within a single 4-week mesocycle (PD-PER-01/02).
- Progression is **separate** from generation (rec #6): it expands a validated base week into weekly prescriptions and must preserve SafetyRuleEngine caps.
- Requirements `WK-PROG-001` (double progression), `WK-PROG-002` (week-based), `WK-PROG-003` (never exceeds intensity caps).

---

<!-- ============================================================= -->
<!-- 20. RECOVERY RULES                                            -->
<!-- ============================================================= -->

# 20. Recovery Rules (PD-RC-01, PD-SCH-01) — `RecoveryEngine`

- **Spacing:** ≥48h between sessions targeting the same muscle group (PD-RC-01).
- **Scheduling:** by **count** — the engine spaces N sessions and rest days across the week; the user assigns concrete calendar days in the UI (PD-SCH-01). Effective training days capped at 6 (≥1 rest day).
- **Recovery personalization from sleep/stress:** out of scope (PD-RC-02; profile gap).
- Requirements `WK-REC-001` (spacing enforced), `WK-REC-002` (≥1 rest day when freq ≥ 6).

---

<!-- ============================================================= -->
<!-- 21. DELOAD RULES                                              -->
<!-- ============================================================= -->

# 21. Deload Rules (PD-DL-01) — `RecoveryEngine`

- If the mesocycle is ≥ 4 weeks, mark a deload week (default: week 4) that reduces volume ~40–50% and caps intensity (higher RIR).
- **⚠ Requires Product Decision:** exact deload cadence and reduction percentage (conservative default in force pending sign-off).
- Requirement `WK-DL-001` (deload week present for ≥4-week plans; volume/intensity reduced).

---

<!-- ============================================================= -->
<!-- 22. SAFETY RULES                                             -->
<!-- ============================================================= -->

# 22. Safety Rules (rec #7, PD-MS-*) — `SafetyRuleEngine`

## 22.1 Principles

- Safety derives **only** from `FitnessProfile` (`requiresMedicalClearance`, `contraindications`, `recommendedIntensity`).
- `SafetyRuleEngine` participates in **two passes** (§12): a pure **pre-pass** (step 2) that builds an immutable `SafetyContext` (`excludedTags`, `excludedPatterns`, `intensityCap`, `requiresClearance`) so Selection/Intensity filter correctly, and a **late enforcement pass** (step 8) that is authoritative and **overrides** selection/intensity on the assembled plan. The enforcement pass must reproduce (never weaken) the pre-pass exclusions/caps. `WorkoutQualityEngine` (step 10) independently re-checks (defense in depth).
- Safety is **non-overridable** by any later step or by Packet 007.

## 22.2 Contraindication exclusion (PD-MS-01, PD-EL-04) — ⚠ medical sign-off

- **Structure (in force):** exercises carry `contraindicationTags`; a rule table maps profile `contraindications` → excluded tags/patterns; matching exercises are removed and safe alternatives re-selected (fallback to bodyweight/isolation).
- **Values (Requires Product Decision — medical):** concrete condition/injury → exclusion mappings. Conservative defaults ship (e.g., back conditions/injury → exclude heavy spinal-loading hinge/squat; cardiovascular conditions → exclude maximal/breath-holding efforts) and are clearly marked for clinical review.
- `WK-SAFE-001`: no plan may include an exercise whose tags match an active exclusion (enforced in Safety **and** re-verified by WorkoutQuality).

## 22.3 Clearance & intensity reduction (PD-MS-02/03, PD-INT-02) — ⚠ sign-off

- When `requiresMedicalClearance === true` (includes `pregnancy`, PD-MS-03): generate a **low-intensity** plan (§16.8 `low` caps) **and** attach the disclaimer (PD-MS-02 = option B). `WK-SAFE-002`.
- Pregnancy handled via the clearance path in MVP (no dedicated programming) — PD-MS-03.
- Exact `low/moderate/high` cap values: ⚠ safety confirmation (§16.8).

## 22.4 Disclaimer & liability (PD-MS-04) — ⚠ legal sign-off

- Every plan references a `disclaimerId`; the UI shows it with the plan. **Legal copy is Requires Product Decision (legal)** — placeholder ships, must be replaced before production. `WK-SEC-004`.

---

<!-- ============================================================= -->
<!-- 23. WORKOUT ELIGIBILITY                                       -->
<!-- ============================================================= -->

# 23. Workout Eligibility — `EligibilityRuleEngine`

Determines whether a plan may be generated (pipeline step 1). Deterministic, profile-only.

| Rule                                          | Outcome                                                                                             |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| No submitted assessment / no `FitnessProfile` | Ineligible → API returns `NOT_FOUND` ("Complete your assessment first")                             |
| `FitnessProfile` present                      | Eligible                                                                                            |
| `requiresMedicalClearance === true`           | Eligible, but routes to the **clearance / low-intensity** path (§22.3) — not blocked (PD-MS-02 = B) |
| `trainingFrequencyPerWeek === 0`              | Eligible; default to 3 with a note (PD-PZ-02)                                                       |
| Missing optional fields                       | Eligible; defaults applied (§25.4)                                                                  |

Requirements `WK-ELIG-001` (no profile ⇒ ineligible), `WK-ELIG-002` (clearance routes, not blocks).

---

<!-- ============================================================= -->
<!-- 24. API CONTRACTS                                            -->
<!-- ============================================================= -->

# 24. API Contracts

Standard envelope `{success,data,meta}`; `withApi` middleware; auth required; RLS enforced; `/api/v1`. Errors reuse the canonical `ApiErrorCode` union (Packet 002).

| ID         | Method | Path                                      | Purpose                                                          | Success `data`              | Errors                        |
| ---------- | ------ | ----------------------------------------- | ---------------------------------------------------------------- | --------------------------- | ----------------------------- |
| WK-API-001 | POST   | `/api/v1/workouts/plan/generate`          | Generate/regenerate → new version (uses latest `FitnessProfile`) | `{ plan, version }`         | 404 (no assessment), 409, 422 |
| WK-API-002 | GET    | `/api/v1/workouts/plan/latest`            | Latest plan + resolved current version                           | `{ plan, version }`         | 404                           |
| WK-API-003 | GET    | `/api/v1/workouts/plan/{id}`              | Owned plan aggregate                                             | `{ plan }`                  | 404                           |
| WK-API-004 | GET    | `/api/v1/workouts/plan/history`           | Paginated version history                                        | `{ versions, nextCursor }`  | —                             |
| WK-API-005 | GET    | `/api/v1/workouts/sessions?week=`         | Sessions for current plan/week                                   | `{ sessions }`              | 404                           |
| WK-API-006 | POST   | `/api/v1/workouts/sessions/{id}/complete` | Mark session completed (PD-AN-01)                                | `{ session }`               | 404, 409                      |
| WK-API-007 | GET    | `/api/v1/exercises`                       | Browse catalog (filter muscle/equipment/pattern), paginated      | `{ exercises, nextCursor }` | —                             |

- **Generate (WK-API-001):** load latest `FitnessProfile`; `EligibilityRuleEngine`; if ineligible → `NOT_FOUND`; run `DeterministicWorkoutGenerator`; persist via `fn_generate_workout_plan_v1`; return new version. **Manual regeneration only** (PD-PZ-03).
- **Pagination:** default 20 / max 100 (API Architecture §8).
- Requirements `WK-API-001…008` (auth + ownership + envelope + versioning behavior).

---

<!-- ============================================================= -->
<!-- 25. VALIDATION RULES                                          -->
<!-- ============================================================= -->

# 25. Validation Rules

## 25.1 Request validation (shared Zod in `@fitness/validation`)

- `generate`: no body.
- `sessions?week=`: `week` integer ≥ 0 (query).
- `sessions/{id}/complete`: `{id}` UUID; no body (or `{ status?: 'completed'|'skipped' }`).
- `exercises`: optional `muscle`, `equipment`, `pattern`, `limit` (≤100), `cursor`.
- Unknown fields rejected (strict); invalid JSON → `VALIDATION_ERROR` (400).

## 25.2 Domain validation

- Generation inputs validated against the `FitnessProfile` type; ineligible profiles handled by `EligibilityRuleEngine`.
- Output validated by `WorkoutQualityEngine` (§16.7) before persistence.

## 25.3 Immutable fields

- Version snapshots, `owner_id`, `created_at`, `generator_id` are never client-mutable.

## 25.4 Defaults for missing optional profile fields (PD-PZ-02)

`secondaryGoals`→`[]`; `motivationLevel`→`medium`; `trainingFrequencyPerWeek`=0→3 (noted); `availableEquipment` empty→bodyweight-only; other optionals → no-op. Generation never fails on optional gaps (`WK-VAL-001`).

---

<!-- ============================================================= -->
<!-- 26. REPOSITORY DESIGN                                         -->
<!-- ============================================================= -->

# 26. Repository Design (`apps/web/src/server/repositories/**`, ADR-004)

- **`WorkoutPlanRepository`** (RLS-scoped): `getOwnPlan()`, `getById(id)`, `generate(plan, snapshot, generatorId)` (via `fn_generate_workout_plan_v1`), `listVersions(limit, cursor)`.
- **`ExerciseRepository`**: `list(filter, limit, cursor)`, `getByIds(ids)` (catalog reads).
- **`WorkoutSessionRepository`**: `listForWeek(planId, week)`, `complete(id)`.
- Thin: map snake_case ↔ camelCase; no business logic; errors mapped to `ApiException` (mirrors Packet 002/003 repos). RPC Postgres error codes mapped: `42501`→FORBIDDEN, `P0002`→NOT_FOUND, `23505`→CONFLICT.
- Requirements `WK-REPO-001…003`.

---

<!-- ============================================================= -->
<!-- 27. SERVICE LAYER DESIGN                                      -->
<!-- ============================================================= -->

# 27. Service Layer Design (`apps/web/src/server/services/**`, ADR-002)

- **`WorkoutService`** — orchestration: `generate()` (load profile → eligibility → generator → persist), `getLatest()`, `getHistory()`, `getSessions()`, `completeSession()`.
- **`DeterministicWorkoutGenerator`** — implements `WorkoutGenerator`; composes the rule engines (§12/§16); pure; one module per engine (PD-ENG-01).
- **`SafetyService`** / **`ProgressionService`** — thin wrappers over `SafetyRuleEngine` / `ProgressionEngine` for reuse/audit.
- Composed in `buildServices` (extends Packet 002/003). Engines live in `apps/web/src/server/workout/engines/*` (web-only per Web-First); contracts/enums in `@fitness/*`.
- Requirements `WK-SVC-001` (no business logic in handlers), `WK-SVC-002` (generator seam used).

---

<!-- ============================================================= -->
<!-- 28. SHARED PACKAGE UPDATES                                    -->
<!-- ============================================================= -->

# 28. Shared Package Updates

- **`@fitness/config`:** `MOVEMENT_PATTERNS`, `MUSCLE_GROUPS`, `EXERCISE_MECHANICS`, `SPLIT_TYPES`, `SESSION_STATUS`, `PLAN_STATUS`, and the §16.8 default tables as typed constants.
- **`@fitness/types`:** `Exercise`, `WorkoutTemplate*`, `WorkoutPlan`, `WorkoutPlanVersion`, `PlanWeek/Day`, `ExercisePrescription`, `CardioPrescription`, `PlanSafetySummary`, `SafetyContext`, `WorkoutSession`, `WorkoutGenerator`, `WorkoutGenerationInput`, regenerated `Database` types. **Reuse the existing `RecommendedIntensity`** type (Packet 003) for intensity levels/caps — do **not** introduce a parallel `IntensityLevel` type.
- **`@fitness/validation`:** request/query schemas (§25.1) + inferred types.
- All additive; must keep the deferred mobile app type-clean (Web-First rule 5). Requirements `WK-PKG-001…003`.

---

<!-- ============================================================= -->
<!-- 29. WEB REQUIREMENTS                                          -->
<!-- ============================================================= -->

# 29. Web Requirements (ADR-003, ADR-007, Design System)

Routes under `apps/web/src/app/(app)/workouts/**` (protected; add `/workouts` to middleware `PROTECTED_ROUTES`). shadcn/ui + TanStack Query.

| ID         | Requirement                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| WK-WEB-001 | Plan overview: generate/regenerate; shows current plan or an empty state guiding to complete the assessment |
| WK-WEB-002 | Weekly view: days, exercises, sets×reps×rest×RIR, warm-up/cooldown, cardio; deload week indicated           |
| WK-WEB-003 | Session view: a day's workout; "Mark complete"                                                              |
| WK-WEB-004 | History: plan versions via `useInfiniteQuery`                                                               |
| WK-WEB-005 | Safety disclaimer surfaced with any plan; low-intensity/clearance state clearly shown                       |
| WK-WEB-006 | Loading / empty / error states; accessibility per §31                                                       |

No mobile UI (Web-First). Catalog + templates authored as reference seed data (migration).

---

<!-- ============================================================= -->
<!-- 30. SECURITY                                                  -->
<!-- ============================================================= -->

# 30. Security (PD-MS-*, ADR-004, Packet 002)

| ID         | Requirement                                                                                                                                                                                                          |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WK-SEC-001 | RLS owner-only on `workout_plans`, `workout_plan_versions`, `workout_sessions`; reference tables (`exercises`, `workout_templates`) have **RLS enabled** with an authenticated `select`-only policy (no user writes) |
| WK-SEC-002 | Version immutability (no owner UPDATE/DELETE on versions)                                                                                                                                                            |
| WK-SEC-003 | All inputs validated via shared Zod; ownership verified in service + DB; reuse `withApi` auth                                                                                                                        |
| WK-SEC-004 | Medical disclaimer required with plans (⚠ legal copy pending)                                                                                                                                                        |
| WK-SEC-005 | Safety exclusions/clearance caps enforced server-side; not client-overridable (also re-checked by WorkoutQuality)                                                                                                    |
| WK-SEC-006 | Contraindication data treated as sensitive; never logged (§33); audit logging future                                                                                                                                 |

---

<!-- ============================================================= -->
<!-- 31. ACCESSIBILITY                                             -->
<!-- ============================================================= -->

# 31. Accessibility (Design System, WCAG AA)

- Keyboard navigation across plan/week/session/history; visible focus.
- Semantic structure for exercise lists (lists/tables with headers); prescriptions readable by screen readers.
- Disclaimer and low-intensity/clearance states announced to assistive tech (`role`/live region).
- Sufficient contrast; large touch targets; respects reduced-motion.
- Requirement `WK-A11Y-001` (keyboard + SR + focus + contrast verified).

---

<!-- ============================================================= -->
<!-- 32. ERROR HANDLING                                            -->
<!-- ============================================================= -->

# 32. Error Handling (API Architecture §5/§10, Packet 002 §29)

- Standardized error envelope with `meta.requestId`; user-safe messages; no internal leakage.
- Mapping: no assessment/profile → `NOT_FOUND` (404); unauthenticated/expired → `UNAUTHORIZED`/`SESSION_EXPIRED` (401); cross-user or missing resource → `NOT_FOUND` (404, no disclosure); invalid input → `VALIDATION_ERROR` (400/422); duplicate/illegal state (e.g., completing an already-completed session) → `CONFLICT` (409); unexpected → `INTERNAL_ERROR` (500).
- `WorkoutQualityEngine` unrepairable failure → plan returned but flagged; a hard internal fault → `INTERNAL_ERROR` (never ship a silently invalid plan).
- Requirements `WK-ERR-001…003`.

---

<!-- ============================================================= -->
<!-- 33. LOGGING                                                   -->
<!-- ============================================================= -->

# 33. Logging (Packet 002 §30)

- Structured logs via the existing logger; correlation id per request.
- Log generation events (plan generated, version N, generatorId, applied intensity level, excluded-contraindication **count**) and session completion.
- **Never log** raw contraindication details or any sensitive health specifics — counts/booleans only.
- Requirements `WK-LOG-001` (generation + completion logged), `WK-LOG-002` (no sensitive health data in logs).

---

<!-- ============================================================= -->
<!-- 34. PERFORMANCE                                               -->
<!-- ============================================================= -->

# 34. Performance

| ID         | Requirement                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| WK-NFR-001 | Generation is synchronous and completes < 500 ms server-side for typical inputs (pure engines; no external calls) |
| WK-NFR-002 | Deterministic output                                                                                              |
| WK-NFR-003 | `/history` and `/exercises` use cursor pagination (≤100)                                                          |
| WK-NFR-004 | Latest plan served from cached `latest_version` JSONB (no regeneration on read)                                   |
| WK-NFR-005 | Catalog queries backed by GIN/btree indexes (§17)                                                                 |

---

<!-- ============================================================= -->
<!-- 35. TESTING STRATEGY                                          -->
<!-- ============================================================= -->

# 35. Testing Strategy

- **Unit (engine-level, table-driven)** — each rule engine in isolation with fixture profiles: Eligibility, Safety (exclusions, clearance caps, pregnancy), SplitSelection, ExerciseSelection (equipment filter, substitution, empty-slot), Volume, Intensity (goal×experience, caps), Progression (double progression, week steps), Recovery (spacing, rest days, deload), WorkoutQuality (invariants + repair). `WK-TEST-001`.
- **Integration** — API + RLS + atomic versioning: generate → latest → history → session complete; no assessment → 404; regenerate → new version; cross-user isolation → 404. `WK-TEST-002`.
- **Safety tests** — no excluded exercise ever appears; clearance ⇒ low-intensity caps; `WorkoutQuality` re-check catches injected violations. `WK-TEST-003`.
- **Determinism regression** — snapshot a generated plan for a fixed profile; assert stability. `WK-TEST-004`.
- **RLS regression** — owner-only + version immutability (parity with Packet 003). `WK-TEST-005`.
- Toolchain: Vitest (unit/integration), Playwright (web) — pending §9.4-O sign-off; until then, live integration smoke + psql RLS checks apply.

---

<!-- ============================================================= -->
<!-- 36. MANUAL QA                                                 -->
<!-- ============================================================= -->

# 36. Manual QA

- Generate for a complete profile → correct split/volume/intensity; disclaimer present.
- Regenerate → new version; history shows both; prior unchanged.
- No submitted assessment → clear "complete assessment" error.
- Bodyweight-only equipment → only performable exercises.
- Contraindication profile → excluded movements absent; safe alternatives present.
- `requiresMedicalClearance` → low-intensity plan + disclaimer.
- Mark a session complete → status updates in the sessions list.
- Cross-user access blocked (404).
- `pnpm lint` / `typecheck` / `build` pass.

---

<!-- ============================================================= -->
<!-- 37. REQUIREMENT IDS                                           -->
<!-- ============================================================= -->

# 37. Requirement IDs

| Prefix                    | Domain                                 |
| ------------------------- | -------------------------------------- |
| WK-FR / WK-FR-INPUT       | Functional / input boundary            |
| WK-PIPE                   | Generation pipeline                    |
| WK-ENG                    | Rule-engine contract                   |
| WK-ELIG                   | Eligibility                            |
| WK-SAFE                   | Safety                                 |
| WK-PROG                   | Progression                            |
| WK-REC / WK-DL            | Recovery / Deload                      |
| WK-VOL / WK-INT           | Volume / Intensity                     |
| WK-QUAL                   | Workout quality                        |
| WK-DOM                    | Domain model                           |
| WK-EL                     | Exercise library                       |
| WK-DB / WK-VER            | Database / Versioning                  |
| WK-API / WK-VAL           | API / Validation                       |
| WK-REPO / WK-SVC / WK-PKG | Repository / Service / Shared packages |
| WK-WEB / WK-A11Y          | Web / Accessibility                    |
| WK-SEC / WK-ERR / WK-LOG  | Security / Error handling / Logging    |
| WK-NFR / WK-TEST          | Performance / Testing                  |

---

<!-- ============================================================= -->
<!-- 38. ACCEPTANCE CRITERIA                                       -->
<!-- ============================================================= -->

# 38. Acceptance Criteria

| ID              | Requirement                         | Acceptance                                                              |
| --------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| WK-FR-001       | Generate from `FitnessProfile` only | Plan produced; no `AssessmentAnswers` read                              |
| WK-FR-002       | Deterministic generation            | Identical inputs ⇒ identical plan (WK-TEST-004)                         |
| WK-FR-003       | Modular rule engines                | Each engine is a separate, independently tested pure module (PD-ENG-01) |
| WK-ELIG-001     | Eligibility gate                    | No profile ⇒ ineligible (404); clearance routes, not blocks             |
| WK-FR-004       | Split selection                     | Matches §16.8                                                           |
| WK-VOL-001      | Volume targets                      | Within experience band                                                  |
| WK-INT-001      | Intensity prescription              | Goal×experience reps/rest/RIR; RIR-based (no absolute kg)               |
| WK-PROG-001     | Progression                         | Double progression, week-based; caps preserved                          |
| WK-REC-001      | Recovery                            | ≥48h/muscle; ≥1 rest day at high freq                                   |
| WK-DL-001       | Deload                              | Present for ≥4-week plans; volume/intensity reduced                     |
| WK-SAFE-001     | Contraindication exclusion          | No excluded exercise appears (Safety + Quality)                         |
| WK-SAFE-002     | Clearance handling                  | Low-intensity plan + disclaimer                                         |
| WK-QUAL-001     | Quality invariants                  | No empty days; volume in band; equipment-feasible; spacing valid        |
| WK-EQ-001       | Equipment feasibility               | Only performable exercises; substitution by pattern/muscle              |
| WK-VER-001      | Versioning                          | Each generation = new immutable version                                 |
| WK-API-002/004  | Latest & history                    | Return current version / paginated versions                             |
| WK-AN-001       | Session completion                  | Status transitions persist                                              |
| WK-FR-015       | Ownership                           | Cross-user denied (404); RLS regression passes                          |
| WK-FR-016       | Manual regeneration                 | New assessment version does not auto-overwrite plans                    |
| WK-VAL-001      | Defaults                            | Generation never fails on optional gaps                                 |
| WK-FR-018       | Generator seam                      | `DeterministicWorkoutGenerator` implements `WorkoutGenerator`           |
| WK-FR-019       | Standardized envelope/errors        | Canonical envelope/codes throughout                                     |
| WK-WEB-001..006 | Web flows                           | generate/view/follow/history + a11y states functional                   |

---

<!-- ============================================================= -->
<!-- 39. DEFINITION OF DONE                                        -->
<!-- ============================================================= -->

# 39. Definition of Done

- All WK-* requirements implemented; every approved Product Decision incorporated (Appendix A) — none omitted.
- Architecture follows ADR-001…008, Packet 002/003 patterns, PD-ENG-01, and Web-First.
- Rule engines are separate pure modules with unit tests; determinism verified.
- Migration applies; RLS + version immutability verified; generated types updated.
- `pnpm lint`, `pnpm typecheck`, `pnpm build` pass (zero errors).
- Web flows verified; safety behaviors verified (exclusions, clearance, disclaimer, quality invariants).
- ⚠ Items pending sign-off (medical mappings PD-EL-04/MS-01; intensity cap values PD-INT-02; clearance policy confirmation PD-MS-02; disclaimer legal copy PD-MS-04; cardio/deload parameters PD-WM-05/DL-01) are clearly marked and **gate production, not structural implementation**.
- Per-phase implementation report generated.

---

<!-- ============================================================= -->
<!-- 40. FUTURE PACKET IMPACT                                      -->
<!-- ============================================================= -->

# 40. Future Packet Impact

- **Packet 005 (Nutrition):** consumes `FitnessProfile` (TDEE/activity/dietary) and may read `WorkoutPlan` (training days/cardio) to align intake. Contract: `WorkoutPlan`/`WorkoutPlanVersion`. No breaking dependency.
- **Packet 006 (AI Infrastructure):** provides the provider-abstracted runtime Packet 007 uses; the `WorkoutGenerator` seam (§14/§16) is the integration point. AI I/O contracts deferred (PD-AI-02).
- **Packet 007 (AI Coach):** may supply an `AiWorkoutGenerator` implementing `WorkoutGenerator` and may adjust/explain plans, but **must honor SafetyRuleEngine exclusions/caps (non-overridable)** and emit the same `WorkoutPlan` contract; the deterministic engine remains the fallback.
- **Packet 008 (Progress Analytics):** consumes `workout_plan_versions` + `workout_sessions` for adherence/volume/progression analytics; adherence definition (PD-AN-02) finalized there. Minimal capture (PD-AN-01) is forward-compatible; richer per-set logging is an additive migration.
- **Cross-packet contracts introduced:** `WorkoutPlan`, `WorkoutPlanVersion`, `Exercise`, `WorkoutGenerator` (in `@fitness/types`). **No breaking changes**; `FitnessProfile` consumed unchanged (PD-PZ-01). **Backward compatibility: full.** Migration work for future packets: none required by 004.

---

<!-- ============================================================= -->
<!-- 41. CLAUDE IMPLEMENTATION RULES                               -->
<!-- ============================================================= -->

# 41. Claude Implementation Rules

Any implementation agent SHALL:

1. Implement only the documented scope; **never invent product behavior** — ⚠ items keep placeholders and stay flagged.
2. Consume **only** `FitnessProfile`; never read `AssessmentAnswers`.
3. Keep generation **deterministic**; no AI/LLM, no randomness, no `Date.now()`/`Math.random()` inside engines.
4. Implement **modular rule engines** (PD-ENG-01): Eligibility, Safety, SplitSelection, ExerciseSelection, Progression, Volume, Intensity, Recovery, WorkoutQuality — one responsibility + one file + independent tests each; the generator only orchestrates.
5. Run `SafetyRuleEngine` late; safety exclusions/caps are non-overridable; `WorkoutQualityEngine` re-checks them.
6. Use append-only **immutable versioning** via the RPC; never mutate versions.
7. Enforce **RLS** owner-only on user tables; reference tables have RLS enabled with an authenticated `select`-only policy (not user-writable).
8. Use shared Zod validation; standard envelope; `withApi`; reuse `current_profile_id()`.
9. Follow **Web-First**: implement web only; keep the deferred mobile app type-clean; place shared contracts in `@fitness/*`.
10. Regenerate Supabase types after the migration; keep `pnpm lint`/`typecheck`/`build` green.
11. Do not modify ADRs, architecture docs, PRD, design, foundation docs, or prior packets/reports without explicit instruction.
12. Produce a per-phase implementation report.

SHALL NOT: introduce AI, bypass safety, prescribe absolute loads, auto-overwrite plans on profile change, or add mobile features.

---

# Appendix A — Product Decision Traceability

Every approved decision in `implementation/reviews/Packet_004_Product_Decisions.md` is incorporated; ⚠ marks values pending medical/safety/legal sign-off.

| Decision  | Outcome                                        | Section              |
| --------- | ---------------------------------------------- | -------------------- |
| PD-EL-01  | In-house seed catalog                          | §15, §17.1           |
| PD-EL-02  | Extended exercise model                        | §14, §17.1           |
| PD-EL-03  | Pattern + muscle taxonomy                      | §15, §28             |
| PD-EL-04  | Exercise + pattern exclusion tags (⚠ mappings) | §15, §22.2           |
| PD-EL-05  | No media (MVP)                                 | §14, §15             |
| PD-WM-01  | Split × experience table                       | §16.8                |
| PD-WM-02  | Set/rep/rest×goal×experience                   | §16.8                |
| PD-WM-03  | Template-slot selection                        | §16.4                |
| PD-WM-04  | Generic warm-up/cooldown                       | §16.1 (WarmupEngine) |
| PD-WM-05  | Cardio for endurance/fat-loss (⚠ params)       | §16.4, §16.8         |
| PD-PR-01  | Double progression                             | §19                  |
| PD-PR-02  | RIR/self-selected loads                        | §16.6, §19           |
| PD-PR-03  | Time/week-based triggers                       | §19                  |
| PD-DL-01  | Deload if ≥4 weeks (⚠ cadence)                 | §21                  |
| PD-RC-01  | ≥48h/muscle spacing                            | §20                  |
| PD-RC-02  | Out of scope                                   | §7, §13              |
| PD-VOL-01 | Experience volume targets                      | §16.8                |
| PD-INT-01 | RIR representation                             | §16.6                |
| PD-INT-02 | Intensity caps (⚠ values)                      | §16.8, §22.3         |
| PD-SCH-01 | Frequency-only scheduling                      | §20                  |
| PD-PER-01 | Linear periodization                           | §19                  |
| PD-PER-02 | 4-week mesocycle                               | §16.8, §19           |
| PD-EQ-01  | Equipment filter + bodyweight fallback         | §16.4                |
| PD-EQ-02  | Substitution = re-selection                    | §16.4                |
| PD-MS-01  | Safety exclusions (⚠ mappings)                 | §22.2                |
| PD-MS-02  | Clearance → low-intensity + disclaimer         | §22.3, §23           |
| PD-MS-03  | Pregnancy → clearance path                     | §22.3                |
| PD-MS-04  | Disclaimer (⚠ legal copy)                      | §22.4                |
| PD-PZ-01  | Keep `FitnessProfile` as-is                    | §7, §13              |
| PD-PZ-02  | Defaults for missing fields                    | §25.4                |
| PD-PZ-03  | Manual regeneration                            | §24                  |
| PD-VER-01 | Append-only immutable versioning               | §18, §17.2           |
| PD-VER-02 | Each generation = new version                  | §18                  |
| PD-VER-03 | Snapshot into version                          | §18                  |
| PD-AN-01  | Minimal session-completion capture             | §17.2                |
| PD-AN-02  | Adherence deferred to 008                      | §40                  |
| PD-AI-01  | Generator seam                                 | §14, §27             |
| PD-AI-02  | AI I/O deferred                                | §40                  |
| PD-ENG-01 | Modular rule engines                           | §16                  |

---

# Appendix B — Workout Generation Examples

These worked examples make expected engine behavior concrete for developers, future AI (Packet 007), and QA. All outputs are **derived from the approved §16.8 tables and the pipeline (§12)** and are therefore illustrative _and_ normative. `⚠` marks values still pending medical/safety/legal sign-off (cardio/deload/clearance/exclusion specifics).

> Reminder (Packet 003 derivation): `recommendedIntensity = low` when `experienceLevel = beginner` **or** `requiresMedicalClearance = true`; `high` only for advanced with no flags; otherwise `moderate`. This is why beginners receive `low` intensity caps even for a hypertrophy goal.

Volume is expressed as **sets per major muscle group per week** (§16.8 band). Loads are always **RIR-based** (never absolute kg — PD-PR-02).

---

## Example 1 — Muscle Gain · Beginner · Bodyweight + Dumbbells · 3×/wk

**Input (FitnessProfile)**

- `primaryGoal`: build_muscle · `experienceLevel`: beginner · `availableEquipment`: [bodyweight, dumbbells] · `trainingLocation`: home · `trainingFrequencyPerWeek`: 3 · `requiresMedicalClearance`: false → `recommendedIntensity`: **low** (beginner)

**Output**

- **Split:** Full Body (SplitSelection: 3×beginner)
- **Volume:** ≈ **8–10 sets / muscle / week** (VolumeEngine: beginner band)
- **Intensity:** reps **8–12**, rest **60–120 s**, **RIR 3–4** (Intensity base build_muscle RIR 1–3 → raised to floor ≥3 by the `low` cap)
- **Recovery:** 3 training days spaced with ≥1 rest day between; ≥48h/muscle (RecoveryEngine)
- **Program:** **4-week** mesocycle; linear progression wks 1–3; **deload wk 4** ⚠
- **Selection:** dumbbell + bodyweight compounds only (goblet squat, DB RDL, push-up, DB row, DB press…); no barbell/machine
- **Safety:** no exclusions (no contraindications); standard disclaimer

**Sample Day A (week 1):** Goblet Squat 3×8–12 @RIR3 · DB Romanian Deadlift 3×8–12 @RIR3 · Push-up 3×8–12 @RIR3 · 1-Arm DB Row 3×8–12 @RIR3 · DB Shoulder Press 2×10–12 @RIR3 · Plank 2× (warm-up + cooldown attached).

---

## Example 2 — Strength · Intermediate · Full Gym · 4×/wk

**Input**

- `primaryGoal`: increase_strength · `experienceLevel`: intermediate · `availableEquipment`: [full_gym] · `trainingFrequencyPerWeek`: 4 · clearance: false → `recommendedIntensity`: **moderate**

**Output**

- **Split:** Upper/Lower (4×intermediate)
- **Volume:** ≈ **12–16 sets / muscle / week**
- **Intensity:** reps **3–6**, rest **2–4 min**, **RIR 1–2** (moderate cap floor ≥2 → effective RIR 2 on most sets)
- **Recovery:** Upper/Lower/Rest/Upper/Lower pattern; ≥48h/muscle
- **Program:** 4-week; linear load/rep progression; deload wk 4 ⚠
- **Selection:** barbell compounds prioritized (back squat, bench, deadlift, OHP, rows) + accessories
- **Safety:** none; standard disclaimer

---

## Example 3 — Fat Loss · Novice · Home (Dumbbells + Bands) · 4×/wk

**Input**

- `primaryGoal`: lose_weight · `experienceLevel`: novice · `availableEquipment`: [dumbbells, resistance_bands, bodyweight] · `trainingFrequencyPerWeek`: 4 · clearance: false → `recommendedIntensity`: **moderate**

**Output**

- **Split:** Upper/Lower (4×novice)
- **Volume:** ≈ **10–12 sets / muscle / week**
- **Intensity:** reps **10–15**, rest **45–75 s**, **RIR 2–3**
- **Cardio:** **2×/week** generic cardio blocks (CardioEngine, fat-loss goal) ⚠ minutes/frequency pending
- **Recovery:** 4 training days spaced; ≥48h/muscle
- **Program:** 4-week; deload wk 4 ⚠
- **Selection:** dumbbell/band exercises only (no barbell/machine); substitutions by pattern where a default needs a barbell
- **Safety:** none; standard disclaimer

---

## Example 4 — Endurance · Intermediate · Bodyweight only · 5×/wk

**Input**

- `primaryGoal`: improve_endurance · `experienceLevel`: intermediate · `availableEquipment`: [] → treated as **bodyweight-only** · `trainingFrequencyPerWeek`: 5 · clearance: false → `recommendedIntensity`: **moderate**

**Output**

- **Split:** Upper/Lower (+Full Body) (5×intermediate)
- **Volume:** ≈ **12–16 sets / muscle / week** (bodyweight variants)
- **Intensity:** reps **15–20**, rest **30–60 s**, **RIR 2–3**
- **Cardio:** **2–3×/week** cardio blocks (endurance goal) ⚠
- **Recovery:** 5 sessions distributed with ≥1 rest day; ≥48h/muscle
- **Program:** 4-week; deload wk 4 ⚠
- **Selection:** bodyweight-only pool (push-up variations, inverted row via bodyweight, split squats, lunges, plank/core); empty slots requiring equipment are dropped and recorded (ExerciseSelection)
- **Safety:** none; standard disclaimer

---

## Example 5 — Muscle Gain · Advanced · Full Gym · 6×/wk · **Medical clearance required** (safety override)

**Input**

- `primaryGoal`: build_muscle · `experienceLevel`: advanced · `availableEquipment`: [full_gym] · `trainingFrequencyPerWeek`: 6 · `requiresMedicalClearance`: **true** (e.g., hypertension) · `contraindications`: ["condition:hypertension"] → `recommendedIntensity`: **low** (clearance forces low)

**Output (safety override in effect — demonstrates SafetyRuleEngine + EligibilityRuleEngine)**

- **Eligibility:** eligible, routed to the **clearance / low-intensity path** (not blocked — PD-MS-02 = B)
- **Split:** Push/Pull/Legs ×2 (6×advanced) — structure unchanged…
- **Volume:** capped toward the **lower** end (SafetyRuleEngine reduces from advanced 16–20 toward the low band)
- **Intensity:** **RIR ≥ 3, lower rep-range, no sets to failure** (`low` caps override the advanced/high defaults)
- **Exclusions:** maximal / breath-holding (Valsalva-heavy) movements excluded for hypertension ⚠ (mapping pending medical); safe alternatives substituted
- **Recovery/Program:** 4-week; deload wk 4 ⚠
- **Safety:** **medical disclaimer attached** (`disclaimerId`); `PlanSafetySummary.requiresMedicalClearance = true`, `appliedIntensityLevel = low`, `excludedContraindications` populated
- **Key QA point:** even for an _advanced_ user requesting high volume, the plan is deterministically de-risked because clearance is required — no later step (including Packet 007 AI) may override this.

---

> **Notes for implementers/QA:** these examples are the expected outputs of the deterministic pipeline for the given profiles. Automated determinism tests (WK-TEST-004) should snapshot at least Examples 1–5. `⚠` values (cardio minutes/frequency, deload cadence/percentage, `low/moderate/high` exact caps, and the hypertension exclusion set) are conservative placeholders pending the sign-offs in §21/§22 and must be confirmed before production; the _structure_ and _relative behavior_ shown here are normative.

---

_End of Packet 004 — Workout Engine, Master Engineering Specification v2.1.0. This document specifies only; it contains no implementation code and invents no product/medical/legal behavior — ⚠ items require the noted sign-offs before production._
