# Packet 003 — Phase 2 Implementation Report

| Field            | Value                                          |
| ---------------- | ---------------------------------------------- |
| Packet           | 003 — Fitness Assessment                       |
| Phase            | 2 — Backend (Repository, Services, API)        |
| Status           | Complete — Awaiting manual architecture review |
| Date             | 2026-07-01                                     |
| Engineer / Agent | Claude Code                                    |

---

## 1. Executive Summary

Phase 2 implements the complete server-side Fitness Assessment backend on top of the Phase 1 data layer: an RLS-scoped repository, three services (orchestration, deterministic profile derivation, submission validation), and the six `/api/v1/assessments/*` route handlers — all wired through the existing `withApi` middleware and standard response envelope. No UI was implemented. All required checks pass (lint, typecheck, build), and an 18-case live integration smoke against local Supabase passed 18/0, covering the full draft → submit → version → latest → history lifecycle plus validation, conflict, ownership isolation, and auth gating.

## 2. Scope Completed

- `AssessmentRepository` (RLS-scoped CRUD, atomic submit via `fn_submit_fitness_assessment_v1`, paginated versions)
- `AssessmentService` (lifecycle orchestration)
- `AssessmentProfileService` (deterministic profile derivation — §13 formulas)
- `AssessmentValidationService` (submit-time strict validation via shared Zod)
- `/api/v1/assessments/*` route handlers (6 endpoints)
- Service composition in `buildServices`
- Standard `withApi` middleware integration (extended to pass route params)

Not implemented (out of scope): web UI, mobile UI, React Hook Form, wizard, history UI, dashboard integration.

## 3. Files Created

| File                                                            | Purpose                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| `apps/web/src/server/repositories/assessment-repository.ts`     | Aggregate + versions persistence, submit RPC, pagination |
| `apps/web/src/server/services/assessment-profile-service.ts`    | Deterministic `FitnessProfile` derivation                |
| `apps/web/src/server/services/assessment-validation-service.ts` | Strict submit validation (shared Zod → 422)              |
| `apps/web/src/server/services/assessment-service.ts`            | Lifecycle orchestration                                  |
| `apps/web/src/app/api/v1/assessments/route.ts`                  | `POST` start/resume draft                                |
| `apps/web/src/app/api/v1/assessments/[id]/route.ts`             | `GET` by id                                              |
| `apps/web/src/app/api/v1/assessments/[id]/draft/route.ts`       | `PATCH` merge draft                                      |
| `apps/web/src/app/api/v1/assessments/[id]/submit/route.ts`      | `POST` submit                                            |
| `apps/web/src/app/api/v1/assessments/latest/route.ts`           | `GET` latest                                             |
| `apps/web/src/app/api/v1/assessments/history/route.ts`          | `GET` paginated history                                  |

## 4. Files Modified

| File                                         | Change                                                                                        |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `apps/web/src/server/middleware/with-api.ts` | Pass route `params` to handlers (2nd `context` arg). Backward-compatible for existing routes. |
| `apps/web/src/server/services/index.ts`      | Compose assessment repository + services into `buildServices`                                 |
| `packages/validation/src/assessment.ts`      | Added `assessmentDraftRequestSchema` + `AssessmentDraftRequest` type (PATCH body)             |

## 5. Database Changes

None. Phase 2 consumes the Phase 1 schema and the `fn_submit_fitness_assessment_v1` RPC. No new migrations.

## 6. Shared Package Changes

`@fitness/validation`: added `assessmentDraftRequestSchema` (wraps `{ answers }`) and the `AssessmentDraftRequest` inferred type. No changes to `@fitness/types` or `@fitness/config`.

## 7. API Changes

Six new endpoints (standard envelope; auth required; ownership enforced by RLS + submit RPC):

| Method | Path                              | Notes                                        |
| ------ | --------------------------------- | -------------------------------------------- |
| POST   | `/api/v1/assessments`             | Create-or-get draft (idempotent)             |
| GET    | `/api/v1/assessments/{id}`        | Fetch owned assessment                       |
| PATCH  | `/api/v1/assessments/{id}/draft`  | Merge partial answers (draft only)           |
| POST   | `/api/v1/assessments/{id}/submit` | Validate → derive profile → version          |
| GET    | `/api/v1/assessments/latest`      | Latest submitted + profile                   |
| GET    | `/api/v1/assessments/history`     | Paginated version history (`limit`/`cursor`) |

Error mapping (§15): `VALIDATION_ERROR` 400 (bad draft body) / 422 (incomplete submit); `NOT_FOUND` 404 (missing or cross-user); `CONFLICT` 409 (re-submit / non-draft edit); `UNAUTHORIZED` 401.

## 8. Verification Results

| Check                                      | Result                                         |
| ------------------------------------------ | ---------------------------------------------- |
| `pnpm lint`                                | 8/8 pass                                       |
| `pnpm typecheck`                           | 8/8 pass (incl. Next route-context validation) |
| `pnpm build`                               | 1/1 (all 6 assessment routes compiled)         |
| Integration smoke (live server + Supabase) | **18/18 pass**                                 |

Integration coverage: start/resume (idempotent); draft merge; draft invalid value → 400; submit incomplete → 422; submit → version 1 with derived profile (BMI ≈ 24.7, TDEE, clearance=false); re-submit → 409; latest with profile; history 1 → 2 versions; edit-latest reopen → version 2; user B cannot read A's assessment → 404; anon → 401.

## 9. ADR Compliance

- **ADR-001** — services/repository under `apps/web/src/server/**`; no top-level dirs.
- **ADR-002** — Route Handlers → service layer → repository → Supabase; handlers hold no business logic.
- **ADR-004** — Supabase-first; RLS-scoped client; atomic submit via Postgres RPC; generated types (unchanged).
- **ADR-006** — profile derivation is deterministic/synchronous (no AI, no background job) — correct for this packet.
- **ADR-007** — validation via shared Zod; the validation service applies (not duplicates) the shared submit schema.
- **ADR-008** — N/A (no notifications).

## 10. Architectural Decisions Followed

- Reused Packet 002 patterns: `withApi` chain, `{success,data,meta}` envelope, `ApiException`/`errors`, `requireIdentity`, RLS-scoped client, composition root.
- Ownership resolved via the DB (`current_profile_id()` in RLS + `resolveOwnerId()` for inserts) — no cross-service coupling.
- `AssessmentValidationService` runs the shared strict schema against **stored** answers at submit time (the submit endpoint carries no body).
- Deep-merge of draft sections in the service; repository stays thin.

## 11. Declared Deviations

- **`withApi` signature extended** to accept Next's route `context` (required 2nd param) so dynamic `[id]` routes receive `params`. Existing Packet 002 routes are unaffected (verified by build/typecheck). This is an internal middleware enhancement, not a contract change.
- `POST /assessments` returns `200` for both create and resume (create-or-get) rather than distinguishing `201`; simpler and idempotent (spec allows 200/201).

## 12. Known Limitations

- Rate limiting is not applied to assessment endpoints (they are authenticated; the in-memory limiter from Packet 002 remains for auth endpoints only).
- Draft answers are merged at the **section** level (shallow per section) — sufficient for the wizard's per-step saves; not a field-level 3-way merge.
- No formal automated test suite yet (Vitest, §9.4-O) — verification used the standard live integration smoke (not committed).
- Profile derivation supports the v1 formulas only; `profileVersion` is fixed at `'1.0'`.

## 13. Future Packet Impact

**Packets enabled by this implementation:**

- **Workout Engine** — can consume the normalized `FitnessProfile` (body metrics, goals, equipment, training location, recommended intensity, contraindications) via `GET /api/v1/assessments/latest`.
- **Nutrition Engine** — can consume TDEE, activity level, dietary pattern, allergies from the same profile.
- **AI Coach** — can consume goals, lifestyle, and clearance flags.
- **Progress Analytics** — the append-only version history provides a time series of profiles.

**Cross-packet contracts introduced/modified:**

- The `FitnessProfile` contract (defined Phase 1) is now **produced and exposed** via the assessments API. Downstream packets should bind to `FitnessProfile` (`profileVersion: '1.0'`) from `@fitness/types`.
- `AssessmentDraftRequest` added to `@fitness/validation` (additive).

**Breaking changes:** None to shipped contracts. The `withApi` change is internal and backward-compatible (existing routes compile and pass).

**Backward compatibility status:** Fully backward compatible. Existing IAM endpoints and shared exports are unchanged in behavior.

**Migration work required for future packets:** None from Phase 2. Future packets that add user-owned tables can reuse the `current_profile_id()` helper and the same RLS pattern. If the profile schema evolves, bump `profileVersion` and add a new derivation path (the version field exists for this).

## 14. Manual Verification Checklist

- [x] `POST /api/v1/assessments` creates/returns a single draft (idempotent)
- [x] `PATCH …/draft` merges partial answers; invalid values → 400
- [x] `POST …/submit` on incomplete answers → 422
- [x] `POST …/submit` on complete answers → 200, version 1, derived profile
- [x] Re-submit of a submitted assessment → 409
- [x] `GET …/latest` returns latest profile; `GET …/history` paginates versions
- [x] Reopen (POST) → draft; re-submit → version 2
- [x] User B cannot read User A's assessment → 404
- [x] Unauthenticated request → 401
- [x] `pnpm lint` / `typecheck` / `build` all pass

## 15. Suggested Next Phase

**Phase 3 — Web wizard** (React Hook Form + Zod): multi-step UI, progress indicator, debounced draft autosave, resume, review, submit, latest/history views — consuming the endpoints delivered here. Then Phase 4 (mobile, online-first). Recommend confirming the Vitest test toolchain (§9.4-O) so the formal unit/integration suite can accompany Phase 3+.

---

## Notes

- Local Supabase stack running (Studio `http://127.0.0.1:54323`). Web dev server running at `http://localhost:3000`.
- Nothing committed; all work is in the working tree pending review.
