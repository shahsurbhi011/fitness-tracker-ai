# 003_Fitness_Assessment

**Version:** 2.0.0
**Status:** Specification Completed (Phase 0) — Ready for Implementation Planning
**Depends On:** Packet 001 – Project Bootstrap, Packet 002 – Identity & Access Management
**Last Updated:** 2026-06-30

---

# 1. Purpose

Implement the complete Fitness Assessment module that captures, validates, stores, versions, and exposes a user's fitness profile. This packet establishes the **canonical, versioned assessment data** and the **normalized Fitness Profile** consumed by subsequent Workout, Nutrition, Progress Analytics, and AI features.

# 2. Objectives

- Capture a complete onboarding assessment across 10 sections.
- Support a single resumable draft per user.
- Validate all input (lenient for drafts, strict for submission).
- Persist append-only, immutable versioned submissions.
- Produce a deterministic normalized Fitness Profile.
- Expose assessment APIs for web and mobile.

# 3. Scope

**In scope:** multi-step assessment flow; one active draft (save/resume); strict submission; append-only versioning; shared validation; assessment APIs; service + repository layers; web (React Hook Form + Zod); mobile (online-first); unit + integration tests.

**Out of scope:** workout/nutrition/AI generation; progress analytics; notifications; **mobile offline draft (deferred to a future packet)**; audit logging beyond timestamps (future).

# 4. Resolved Decisions (Phase 0)

| #   | Decision                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Primary table is **`fitness_assessments`** (aligns with `04_Database_Architecture.md`).                                                                                 |
| D2  | **One active draft per user** (enforced by a unique index).                                                                                                             |
| D3  | **Append-only, immutable versioning** via `fitness_assessment_versions`.                                                                                                |
| D4  | **Online-first**; mobile offline support is explicitly deferred.                                                                                                        |
| D5  | **React Hook Form + Zod** for the web wizard (Zod schemas from `@fitness/validation`).                                                                                  |
| D6  | Answers are stored as validated **JSONB** (single schema source of truth); the original packet's separate `assessment_answers` per-row table is superseded — see §10.7. |
| D7  | Submission is atomic via a Postgres function (`fn_submit_fitness_assessment_v1`) — see §10.6.                                                                           |

# 5. Requirement Identifier Convention

```
FA-FR-###    Functional requirement
FA-VAL-###   Validation rule
FA-DB-###    Database requirement
FA-API-###   API requirement
FA-PROF-###  Fitness Profile contract
FA-SEC-###   Security requirement
FA-NFR-###   Non-functional requirement
FA-QA-###    Acceptance / QA
```

# 6. User Journey

1. Start assessment (create-or-get draft).
2. Complete the questionnaire step by step.
3. Auto/explicit save draft (one draft per user).
4. Resume the draft later (any device, online).
5. Review answers.
6. Submit (strict validation → immutable version + normalized profile).
7. Edit later → reopens draft → re-submit → new version.
8. View latest profile and version history.

---

# 7. Assessment Sections & Question Catalogue

Units: users may input **metric or imperial**; the client/service converts to **canonical metric** (`cm`, `kg`) before persistence. "Required" below means required **at submission** (drafts may omit any field).

## 7.1 Section: Personal Information (`personal`)

| Field key       | Label          | Type              | Required | Options / Range           |
| --------------- | -------------- | ----------------- | -------- | ------------------------- |
| `dateOfBirth`   | Date of birth  | ISO date (string) | Yes      | Age 13–100 (derived)      |
| `biologicalSex` | Biological sex | enum              | Yes      | `male`, `female`, `other` |
| `timezone`      | Time zone      | IANA string       | No       | e.g. `Asia/Kolkata`       |

## 7.2 Section: Body Metrics (`body`)

| Field key           | Label              | Type   | Required | Range                |
| ------------------- | ------------------ | ------ | -------- | -------------------- |
| `measurementSystem` | Units              | enum   | Yes      | `metric`, `imperial` |
| `heightCm`          | Height (canonical) | number | Yes      | 90–250               |
| `weightKg`          | Weight (canonical) | number | Yes      | 30–400               |
| `targetWeightKg`    | Target weight      | number | No       | 30–400               |
| `bodyFatPercentage` | Body fat %         | number | No       | 3–60                 |

## 7.3 Section: Goals (`goals`)

| Field key              | Label            | Type   | Required | Options                                                                                                       |
| ---------------------- | ---------------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| `primaryGoal`          | Primary goal     | enum   | Yes      | `lose_weight`, `build_muscle`, `improve_endurance`, `increase_strength`, `general_fitness`, `maintain_health` |
| `secondaryGoals`       | Secondary goals  | enum[] | No       | Same set; max 3; distinct; excludes `primaryGoal`                                                             |
| `targetTimeframeWeeks` | Target timeframe | int    | No       | 4–104                                                                                                         |
| `motivationLevel`      | Motivation       | enum   | No       | `low`, `medium`, `high`                                                                                       |

## 7.4 Section: Activity Level (`activity`)

| Field key            | Label           | Type | Required | Options                                                                               |
| -------------------- | --------------- | ---- | -------- | ------------------------------------------------------------------------------------- |
| `dailyActivityLevel` | Daily activity  | enum | Yes      | `sedentary`, `lightly_active`, `moderately_active`, `very_active`, `extremely_active` |
| `occupationType`     | Occupation type | enum | No       | `desk`, `standing`, `physical`, `mixed`                                               |
| `stepsPerDayBand`    | Steps/day       | enum | No       | `under_5k`, `5k_10k`, `10k_15k`, `over_15k`                                           |

## 7.5 Section: Exercise Experience (`experience`)

| Field key                     | Label                 | Type   | Required | Options / Range                                                                           |
| ----------------------------- | --------------------- | ------ | -------- | ----------------------------------------------------------------------------------------- |
| `experienceLevel`             | Experience            | enum   | Yes      | `beginner`, `novice`, `intermediate`, `advanced`                                          |
| `trainingFrequencyPerWeek`    | Current sessions/week | int    | Yes      | 0–14                                                                                      |
| `preferredWorkoutDurationMin` | Preferred duration    | enum   | No       | `15`, `30`, `45`, `60`, `90`                                                              |
| `familiarActivities`          | Familiar activities   | enum[] | No       | `weightlifting`, `running`, `cycling`, `yoga`, `hiit`, `swimming`, `sports`, `bodyweight` |

## 7.6 Section: Medical & Safety (`medical`) — sensitive

| Field key              | Label                      | Type    | Required             | Options                                                                                                  |
| ---------------------- | -------------------------- | ------- | -------------------- | -------------------------------------------------------------------------------------------------------- |
| `hasMedicalConditions` | Any medical conditions?    | boolean | Yes                  | —                                                                                                        |
| `medicalConditions`    | Conditions                 | enum[]  | Conditional*         | `hypertension`, `heart_disease`, `diabetes`, `asthma`, `joint_issues`, `back_pain`, `pregnancy`, `other` |
| `injuries`             | Current injuries           | enum[]  | No                   | `knee`, `shoulder`, `back`, `ankle`, `wrist`, `hip`, `other`                                             |
| `takesMedication`      | Takes medication           | boolean | No                   | —                                                                                                        |
| `safetyAcknowledged`   | Safety disclaimer accepted | boolean | Yes (must be `true`) | —                                                                                                        |

\* Required (non-empty) when `hasMedicalConditions === true`.

## 7.7 Section: Equipment (`equipment`)

| Field key            | Label           | Type   | Required | Options                                                                                                                      |
| -------------------- | --------------- | ------ | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `trainingLocation`   | Where you train | enum   | Yes      | `home`, `gym`, `outdoor`, `mixed`                                                                                            |
| `availableEquipment` | Equipment       | enum[] | Yes (≥1) | `bodyweight`, `dumbbells`, `barbell`, `kettlebell`, `resistance_bands`, `pull_up_bar`, `bench`, `cardio_machine`, `full_gym` |

## 7.8 Section: Nutrition Preferences (`nutrition`)

| Field key        | Label           | Type   | Required | Options / Range                                                                               |
| ---------------- | --------------- | ------ | -------- | --------------------------------------------------------------------------------------------- |
| `dietaryPattern` | Dietary pattern | enum   | Yes      | `omnivore`, `vegetarian`, `vegan`, `pescatarian`, `keto`, `paleo`, `halal`, `kosher`, `other` |
| `allergies`      | Allergies       | enum[] | No       | `nuts`, `dairy`, `gluten`, `shellfish`, `eggs`, `soy`, `other`                                |
| `mealsPerDay`    | Meals/day       | int    | No       | 1–8                                                                                           |
| `dislikedFoods`  | Disliked foods  | string | No       | ≤ 280 chars                                                                                   |

## 7.9 Section: Lifestyle & Schedule (`lifestyle`)

| Field key              | Label          | Type   | Required | Options / Range                   |
| ---------------------- | -------------- | ------ | -------- | --------------------------------- |
| `sleepHoursPerNight`   | Sleep (hrs)    | number | No       | 3–14                              |
| `stressLevel`          | Stress         | enum   | No       | `low`, `moderate`, `high`         |
| `preferredWorkoutDays` | Preferred days | enum[] | No       | `mon`…`sun`                       |
| `preferredWorkoutTime` | Preferred time | enum   | No       | `morning`, `afternoon`, `evening` |

## 7.10 Section: Review & Submit (`review`)

No new data fields. Displays a read-only summary of all sections and requires:

| Field key       | Type    | Required             |
| --------------- | ------- | -------------------- |
| `termsAccepted` | boolean | Yes (must be `true`) |

---

# 8. Answer Data Model & Types

Answers are a single typed object persisted as JSONB (`FA-DB-002`). It is the shape validated by the shared Zod schemas (§9) and stored on `fitness_assessments.answers` and each version snapshot.

```ts
// @fitness/types — AssessmentAnswers (canonical, post-conversion to metric)
interface AssessmentAnswers {
  personal?: {
    dateOfBirth?: string; // ISO date
    biologicalSex?: 'male' | 'female' | 'other';
    timezone?: string;
  };
  body?: {
    measurementSystem?: 'metric' | 'imperial';
    heightCm?: number;
    weightKg?: number;
    targetWeightKg?: number;
    bodyFatPercentage?: number;
  };
  goals?: {
    primaryGoal?: Goal;
    secondaryGoals?: Goal[];
    targetTimeframeWeeks?: number;
    motivationLevel?: 'low' | 'medium' | 'high';
  };
  activity?: {
    dailyActivityLevel?: ActivityLevel;
    occupationType?: OccupationType;
    stepsPerDayBand?: StepsBand;
  };
  experience?: {
    experienceLevel?: ExperienceLevel;
    trainingFrequencyPerWeek?: number;
    preferredWorkoutDurationMin?: 15 | 30 | 45 | 60 | 90;
    familiarActivities?: Activity[];
  };
  medical?: {
    hasMedicalConditions?: boolean;
    medicalConditions?: MedicalCondition[];
    injuries?: Injury[];
    takesMedication?: boolean;
    safetyAcknowledged?: boolean;
  };
  equipment?: { trainingLocation?: TrainingLocation; availableEquipment?: Equipment[] };
  nutrition?: {
    dietaryPattern?: DietaryPattern;
    allergies?: Allergy[];
    mealsPerDay?: number;
    dislikedFoods?: string;
  };
  lifestyle?: {
    sleepHoursPerNight?: number;
    stressLevel?: 'low' | 'moderate' | 'high';
    preferredWorkoutDays?: Weekday[];
    preferredWorkoutTime?: 'morning' | 'afternoon' | 'evening';
  };
  review?: { termsAccepted?: boolean };
}
```

All enum unions (`Goal`, `ActivityLevel`, etc.) are defined once in `@fitness/config` (option sets) and re-exported as types in `@fitness/types` so web, mobile, and validation agree (`FA-FR-014`).

---

# 9. Validation Rules

Two tiers of shared Zod schemas in `@fitness/validation` (`FA-VAL-001`):

- **Draft schema (`assessmentDraftSchema`)** — every field optional; each present field must satisfy its type/range; unknown keys rejected (`.strict()` per section). Used by `PATCH …/draft`.
- **Submit schema (`assessmentSubmitSchema`)** — all "Required (Yes)" fields present and valid, plus cross-field rules below. Used by `POST …/submit`.

**Cross-field & business rules (`FA-VAL-002` … `FA-VAL-010`):**

| ID         | Rule                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| FA-VAL-002 | `dateOfBirth` implies age ∈ [13, 100]; age < 13 is rejected.                                                            |
| FA-VAL-003 | If `medical.hasMedicalConditions === true`, then `medical.medicalConditions` is non-empty.                              |
| FA-VAL-004 | `medical.safetyAcknowledged === true` and `review.termsAccepted === true` required to submit.                           |
| FA-VAL-005 | `equipment.availableEquipment` has ≥ 1 entry.                                                                           |
| FA-VAL-006 | `goals.secondaryGoals`: max 3, distinct, excludes `primaryGoal`.                                                        |
| FA-VAL-007 | Numeric ranges enforced (height 90–250 cm, weight 30–400 kg, body fat 3–60 %, sleep 3–14 h, meals 1–8, frequency 0–14). |
| FA-VAL-008 | Invalid JSON body → `VALIDATION_ERROR` (HTTP 400).                                                                      |
| FA-VAL-009 | Unknown/extra fields rejected (strict schemas).                                                                         |
| FA-VAL-010 | Validation executes before authorization/business logic (middleware order, Packet 002 §22).                             |

Imperial → metric conversion happens before validation/persistence; only canonical metric values are stored.

---

# 10. Database Schema

Migration: `supabase/migrations/0002_create_fitness_assessments.sql` (`FA-DB-001`). UUID v4 default (`gen_random_uuid()`, per Packet 002 §9.4-B). All tables: RLS enabled, owner-only, audit timestamps, generated types regenerated via `scripts/gen-types.sh`.

## 10.1 `fitness_assessments` (aggregate — one row per user)

| Column            | Type        | Constraints                                                     |
| ----------------- | ----------- | --------------------------------------------------------------- |
| `id`              | uuid        | PK, default `gen_random_uuid()`                                 |
| `owner_id`        | uuid        | NOT NULL, UNIQUE, FK → `profiles(id)` ON DELETE CASCADE         |
| `status`          | text        | NOT NULL, default `'draft'`, CHECK in (`'draft'`,`'submitted'`) |
| `current_version` | integer     | NOT NULL, default `0`                                           |
| `answers`         | jsonb       | NOT NULL, default `'{}'::jsonb` (working answers)               |
| `profile`         | jsonb       | NULL until first submission (latest normalized profile)         |
| `submitted_at`    | timestamptz | NULL                                                            |
| `created_at`      | timestamptz | NOT NULL, default `now()`                                       |
| `updated_at`      | timestamptz | NOT NULL, default `now()` (trigger-maintained)                  |
| `deleted_at`      | timestamptz | NULL (future soft delete)                                       |

**Indexes (`FA-DB-003`):** PK(`id`); UNIQUE(`owner_id`) — enforces D2 one assessment aggregate per user; `idx(status)`; `idx(updated_at)`.

## 10.2 `fitness_assessment_versions` (append-only, immutable)

| Column          | Type        | Constraints                                                            |
| --------------- | ----------- | ---------------------------------------------------------------------- |
| `id`            | uuid        | PK, default `gen_random_uuid()`                                        |
| `assessment_id` | uuid        | NOT NULL, FK → `fitness_assessments(id)` ON DELETE CASCADE             |
| `owner_id`      | uuid        | NOT NULL, FK → `profiles(id)` ON DELETE CASCADE (denormalized for RLS) |
| `version`       | integer     | NOT NULL                                                               |
| `answers`       | jsonb       | NOT NULL (immutable snapshot)                                          |
| `profile`       | jsonb       | NOT NULL (immutable snapshot)                                          |
| `created_at`    | timestamptz | NOT NULL, default `now()`                                              |

**Indexes:** PK(`id`); UNIQUE(`assessment_id`, `version`); `idx(owner_id, created_at desc)`.

## 10.3 Row Level Security (`FA-SEC-001`, `FA-DB-004`)

Both tables: `enable row level security`; grants to `authenticated`, none to `anon` (Packet 002 §9.4-D pattern). Ownership predicate resolves the acting profile:

```
owner_id = (select id from public.profiles where auth_user_id = auth.uid())
```

- `fitness_assessments`: owner SELECT / INSERT / UPDATE / DELETE.
- `fitness_assessment_versions`: owner **SELECT only**; **no UPDATE, no DELETE** (immutability, `FA-DB-005`); INSERT performed only inside the submit function.

## 10.4 `updated_at` trigger

Reuse the `set_updated_at()` trigger pattern from migration 0001 on `fitness_assessments`.

## 10.5 Constraints summary

One aggregate per user (UNIQUE `owner_id`); status enumerated; versions unique per assessment; versions immutable; FKs cascade from `profiles`.

## 10.6 Submit function (atomicity — `FA-DB-006`, D7)

```
fn_submit_fitness_assessment_v1(p_assessment_id uuid, p_profile jsonb) returns fitness_assessments
```

`SECURITY INVOKER` plpgsql function executed in one transaction: verify the row is owned and `status='draft'`; compute `v_next = current_version + 1`; INSERT a `fitness_assessment_versions` row (`answers` copied from the aggregate, `profile = p_profile`, `version = v_next`); UPDATE the aggregate (`status='submitted'`, `current_version=v_next`, `profile=p_profile`, `submitted_at=now()`); return the updated row. RLS applies to the invoker.

## 10.7 Note on `assessment_answers`

The original draft proposed a normalized per-question `assessment_answers` table. Per D6 this is **superseded by JSONB `answers`** (single schema source of truth, simpler for a dynamic questionnaire, fully validated by shared Zod). This is a documented deviation from `04_Database_Architecture.md §6`, recommended for that doc to be reconciled.

---

# 11. Versioning Model (`FA-FR-004`)

- Append-only: each successful submit creates exactly one immutable `fitness_assessment_versions` row with the full answers + derived profile.
- `current_version` increments per submission; version 1 is the first submission (drafts are version 0).
- Versions are never updated or deleted (RLS denies UPDATE/DELETE).
- **History** = `fitness_assessment_versions` ordered by `version desc`.
- **Edit latest** = reopen the aggregate to `draft` (answers retained), then submit → new version (`current_version + 1`).

# 12. Draft Lifecycle (`FA-FR-002`, `FA-FR-003`)

States: `none → draft → submitted → draft → submitted …` on a single aggregate row (D2).

| Trigger             | Behavior                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /assessments` | Create-or-get: if no row, create `draft`; if `submitted`, reopen to `draft` (answers retained for editing); if already `draft`, return it (idempotent). |
| `PATCH …/draft`     | Deep-merge partial answers, lenient validation, remain `draft`, bump `updated_at`.                                                                      |
| `POST …/submit`     | Strict validation → derive profile → `fn_submit_fitness_assessment_v1` → `submitted` + new version.                                                     |
| Resume              | `GET /assessments/{id}` or `GET /assessments/latest` returns the row with current `answers`.                                                            |

There is at most one draft per user at any time (UNIQUE `owner_id`).

---

# 13. Normalized Fitness Profile Contract (`FA-PROF-###`)

The profile is **deterministically derived** in `AssessmentProfileService` (no AI). It is the cross-packet contract (see §25) and is versioned by `profileVersion`.

```ts
// @fitness/types — FitnessProfile (FA-PROF-001)
interface FitnessProfile {
  profileVersion: '1.0';
  age: number; // derived from dateOfBirth
  biologicalSex: 'male' | 'female' | 'other';
  heightCm: number;
  weightKg: number;
  bmi: number; // weightKg / (heightM^2), 1 decimal
  bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese';
  bmr: number; // Mifflin–St Jeor
  tdee: number; // bmr * activityMultiplier
  activityLevel: ActivityLevel;
  activityMultiplier: number; // 1.2 / 1.375 / 1.55 / 1.725 / 1.9
  primaryGoal: Goal;
  secondaryGoals: Goal[];
  experienceLevel: ExperienceLevel;
  trainingFrequencyPerWeek: number;
  trainingLocation: TrainingLocation;
  availableEquipment: Equipment[];
  dietaryPattern: DietaryPattern;
  allergies: Allergy[];
  requiresMedicalClearance: boolean; // derived (FA-PROF-004)
  contraindications: string[]; // derived from conditions/injuries
  recommendedIntensity: 'low' | 'moderate' | 'high'; // derived (FA-PROF-005)
  units: 'metric'; // canonical
}
```

**Formulas (`FA-PROF-002`, `FA-PROF-003`):**

- BMI = `weightKg / (heightCm/100)^2`; categories: <18.5 underweight, <25 normal, <30 overweight, ≥30 obese.
- BMR (Mifflin–St Jeor): male `10·kg + 6.25·cm − 5·age + 5`; female `… − 161`; `other` uses the average of both.
- TDEE = `BMR × activityMultiplier` (sedentary 1.2, lightly 1.375, moderately 1.55, very 1.725, extremely 1.9).
- `requiresMedicalClearance = true` if any of `{heart_disease, hypertension, pregnancy}` present (FA-PROF-004).
- `recommendedIntensity`: `low` if `requiresMedicalClearance` or `experienceLevel='beginner'`; `high` if `advanced` and no flags; else `moderate`.

---

# 14. API Contracts (`FA-API-###`)

Standard Packet 002 envelope (`{success,data,meta}` with `meta.requestId`/`timestamp`). All endpoints require authentication; `{id}` routes enforce ownership (RLS + service check). Base path `/api/v1`.

| ID         | Method | Path                                         | Auth | Body                                      | Success (data)                         | Status  |
| ---------- | ------ | -------------------------------------------- | ---- | ----------------------------------------- | -------------------------------------- | ------- |
| FA-API-001 | POST   | `/api/v1/assessments`                        | Yes  | —                                         | `{ assessment }` (create-or-get draft) | 200/201 |
| FA-API-002 | GET    | `/api/v1/assessments/{id}`                   | Yes  | —                                         | `{ assessment }`                       | 200     |
| FA-API-003 | PATCH  | `/api/v1/assessments/{id}/draft`             | Yes  | `{ answers: Partial<AssessmentAnswers> }` | `{ assessment }` (merged)              | 200     |
| FA-API-004 | POST   | `/api/v1/assessments/{id}/submit`            | Yes  | —                                         | `{ assessment, profile, version }`     | 200     |
| FA-API-005 | GET    | `/api/v1/assessments/latest`                 | Yes  | —                                         | `{ assessment, profile }`              | 200     |
| FA-API-006 | GET    | `/api/v1/assessments/history?limit=&cursor=` | Yes  | —                                         | `{ versions: [...], nextCursor }`      | 200     |

**Shapes:**

```ts
Assessment = {
  id: string; status: 'draft' | 'submitted'; currentVersion: number;
  answers: AssessmentAnswers; profile: FitnessProfile | null;
  submittedAt: string | null; createdAt: string; updatedAt: string;
};
AssessmentVersionSummary = { version: number; createdAt: string; profile: FitnessProfile };
```

**Conventions (`FA-API-007`…010):** `/history` cursor pagination, default 20 / max 100 (API Architecture §8); `GET /latest` → 404 if never submitted; submit is idempotency-guarded (re-submit of a `submitted` row → 409); `{id}` not owned → 404 (avoid existence disclosure).

---

# 15. Error Codes (`FA-API-011`)

Reuses the canonical `ApiErrorCode` union (Packet 002 `@fitness/types`); no new codes are introduced. Mapping:

| Condition                                               | Code                               | HTTP                |
| ------------------------------------------------------- | ---------------------------------- | ------------------- |
| Invalid/extra fields, bad JSON, draft schema fail       | `VALIDATION_ERROR`                 | 400                 |
| Submit fails strict/cross-field validation (incomplete) | `VALIDATION_ERROR`                 | 422                 |
| Unauthenticated / expired session                       | `UNAUTHORIZED` / `SESSION_EXPIRED` | 401                 |
| Acting on another user's assessment                     | `NOT_FOUND`                        | 404 (no disclosure) |
| Assessment / latest not found                           | `NOT_FOUND`                        | 404                 |
| Submitting an already-submitted (non-draft) assessment  | `CONFLICT`                         | 409                 |
| Unexpected                                              | `INTERNAL_ERROR`                   | 500                 |

Error envelope carries `meta.requestId`; messages are user-safe and never leak internals.

---

# 16. Service Layer (`apps/web/src/server/services/`)

- **AssessmentService** — orchestrates create-or-get draft, merge draft, submit (calls profile derivation + repository submit RPC), latest, history.
- **AssessmentProfileService** — deterministic normalization (§13). No AI.
- **AssessmentValidationService** — **business-rule** validation only (cross-field/medical gating in §9); schema validation stays in shared Zod via middleware (no duplication, ADR-007).

# 17. Repository Layer (`apps/web/src/server/repositories/`)

- **AssessmentRepository** over the RLS-scoped client: `getByOwner`, `getById`, `createOrGetDraft`, `mergeDraft`, `submit(profile)` (via `fn_submit_fitness_assessment_v1`), `listVersions(limit, cursor)`. Maps snake_case ↔ camelCase. No business logic.

# 18. Web Implementation Plan (`FA-FR-010`)

- Location: `apps/web/src/app/(app)/assessment/**` (protected).
- Stack: **React Hook Form + `@hookform/resolvers/zod`** (D5) with the shared section schemas; shadcn primitives; TanStack Query for draft load/save/submit mutations.
- Multi-step wizard with progress indicator; per-step validation; debounced draft autosave (`PATCH …/draft`); resume from server draft on mount; review page; submit; latest/history views.
- New web deps: `react-hook-form`, `@hookform/resolvers`.

# 19. Mobile Implementation Plan (online-first, D4) (`FA-FR-011`)

- Native RN wizard (ADR-003) under `apps/mobile/src/screens/assessment/**`; resume + submit via the API with bearer; TanStack Query. **No offline persistence in this packet** (deferred).

# 20. Shared Package Updates (`FA-FR-014`)

- `@fitness/config`: option/enum sets (goals, activity, equipment, dietary, etc.), section order, limits, activity multipliers.
- `@fitness/types`: `AssessmentAnswers`, `Assessment`, `FitnessProfile` (+ enum types), regenerated `Database` types.
- `@fitness/validation`: `assessmentDraftSchema`, `assessmentSubmitSchema`, per-section schemas + inferred input types.

# 21. Security (`FA-SEC-###`)

- FA-SEC-001 RLS owner-only on both tables; version immutability.
- FA-SEC-002 Authenticated users only; ownership verified in service + DB.
- FA-SEC-003 Medical/health answers are **sensitive PII**; treat as special-category — explicit disclaimer (`safetyAcknowledged`) and terms (`termsAccepted`) captured; data minimization; retention/erasure align with future compliance packet.
- FA-SEC-004 Strict input validation; reject unknown fields; never log answer contents (Packet 002 §30).
- FA-SEC-005 Submit guarded against double submission (CONFLICT).

# 22. Performance (`FA-NFR-###`)

- FA-NFR-001 `/history` cursor pagination (≤100).
- FA-NFR-002 Latest profile read served from cached `profile` JSONB on the aggregate (no recompute).
- FA-NFR-003 Atomic submit via single RPC round-trip.
- FA-NFR-004 Indexes per §10; draft reads O(1) by `owner_id`.

# 23. Accessibility (`FA-NFR-005`)

Wizard: keyboard navigation; focus moves to the step heading on change; progress announced (`aria-current`, live region); errors programmatically associated with inputs (RHF + `aria-describedby`); labels on every control; large touch targets (mobile); reduced cognitive load (one section per step). Mirrors Packet 002 §28.

# 24. Functional Requirements & Acceptance Criteria

| ID        | Requirement                  | Acceptance                                                             |
| --------- | ---------------------------- | ---------------------------------------------------------------------- |
| FA-FR-001 | Capture all 10 sections      | All fields in §7 are persistable                                       |
| FA-FR-002 | One resumable draft per user | Second `POST` returns the same draft; DB UNIQUE(`owner_id`) holds      |
| FA-FR-003 | Save & resume draft          | `PATCH …/draft` merges; reload returns merged answers                  |
| FA-FR-004 | Append-only versioning       | Each submit creates an immutable version; `current_version` increments |
| FA-FR-005 | Strict submission            | Submit rejects incomplete/invalid input with `VALIDATION_ERROR`        |
| FA-FR-006 | Normalized profile           | Submit produces a `FitnessProfile` per §13 formulas                    |
| FA-FR-007 | Latest endpoint              | `GET /latest` returns latest assessment + profile (404 if none)        |
| FA-FR-008 | History endpoint             | `GET /history` returns versions desc, paginated                        |
| FA-FR-009 | Ownership enforced           | Cross-user access returns 404; RLS regression passes                   |
| FA-FR-010 | Web wizard                   | Multi-step RHF+Zod flow with autosave/resume/review/submit             |
| FA-FR-011 | Mobile wizard (online)       | Native flow resumes + submits via API                                  |
| FA-FR-012 | Edit latest                  | Reopens draft, re-submit creates a new version                         |
| FA-FR-013 | Standardized errors          | All errors use the canonical envelope/codes (§15)                      |
| FA-FR-014 | Shared contracts             | Types/validation/config centralized; no duplication                    |

# 25. Dependency Matrix (forward contracts)

| Assessment Output (profile field)                                     | Consumed By                 |
| --------------------------------------------------------------------- | --------------------------- |
| `heightCm`/`weightKg`/`bmi`/`tdee`                                    | Workout & Nutrition Engines |
| `primaryGoal`/`secondaryGoals`                                        | Workout & AI Coach          |
| `activityLevel`/`activityMultiplier`                                  | Nutrition & Workout         |
| `availableEquipment`/`trainingLocation`                               | Workout Engine              |
| `dietaryPattern`/`allergies`                                          | Nutrition Engine            |
| `requiresMedicalClearance`/`contraindications`/`recommendedIntensity` | Workout & AI Coach (safety) |

The `FitnessProfile` (`profileVersion`) is the stable contract; downstream packets bind to it.

# 26. Verification & Definition of Done

**Verification:**

```bash
pnpm lint
pnpm typecheck
pnpm build
```

Plus (where applicable) integration tests against local Supabase + RLS regression (per the established phase cadence).

**Definition of Done:** functional requirements complete; architecture follows ADR-001…008 and §4 decisions; zero lint/type errors; successful production build; migration applies with RLS verified; implementation report generated per phase.

# 27. Manual QA

Create assessment · save draft · resume draft · submit · edit latest → new version · view latest · view history · validation rejects bad input · unauthorized/cross-user access blocked.

---

## Revision History

| Version | Date       | Notes                                                                                                                                                                                                                     |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0.0   | 2026-06-30 | Initial draft (high-level)                                                                                                                                                                                                |
| 2.0.0   | 2026-06-30 | Phase 0 specification completion: question catalogue, field/types, validation, DB schema, versioning, draft lifecycle, Fitness Profile contract, API contracts, error codes, requirement IDs & acceptance; resolved D1–D7 |

_End of Packet 003 (Specification v2.0.0)_
