# Packet 003 — Phase 3 Implementation Report

| Field            | Value                                    |
| ---------------- | ---------------------------------------- |
| Packet           | 003 — Fitness Assessment                 |
| Phase            | 3 — Web Assessment Wizard + History View |
| Status           | Complete — Awaiting architecture review  |
| Date             | 2026-07-01                               |
| Engineer / Agent | Claude Code                              |

---

## 1. Executive Summary

Phase 3 delivers the complete web experience for the Fitness Assessment on top of the Phase 2 API: a multi-step, config-driven wizard (React Hook Form + Zod) with a progress indicator, debounced autosave, resume-from-draft, a review step, and submission — plus an **assessment history view** (versioned submissions with derived-profile summaries). Scope was limited to the approved web items; no mobile, offline, analytics, or downstream (workout/nutrition/AI/notifications) work. All required checks pass (lint, typecheck, build), and live smokes confirm route protection, page rendering, and the full submit → history data path.

## 2. Scope Completed

- Multi-step assessment wizard (10 sections → review), config-driven from shared option sets
- React Hook Form + `@hookform/resolvers/zod` (shared `assessmentSubmitSchema`)
- Zod validation (per-step `trigger`; full validation + jump-to-first-error on submit)
- Progress indicator (step X of N + bar)
- Draft autosave (debounced `PATCH …/draft` + save on step advance)
- Resume draft (`POST /assessments` create-or-get on mount)
- Review page (read-only summary)
- Submit flow (validate → submit → confirmation)
- **Assessment history view** (`GET /history`, cursor pagination via TanStack `useInfiniteQuery`)

Not implemented (out of scope): mobile UI, offline support, analytics, workout, nutrition, AI, notifications.

## 3. Files Created

| File                                                        | Purpose                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| `apps/web/src/components/assessment/steps.ts`               | Config-driven step + field definitions; option formatter                 |
| `apps/web/src/components/assessment/field.tsx`              | Reusable RHF field (date/text/number/boolean/select/multiselect)         |
| `apps/web/src/components/assessment/assessment-wizard.tsx`  | Wizard (progress, autosave, resume, per-step validation, review, submit) |
| `apps/web/src/components/assessment/assessment-history.tsx` | History view (versioned profile summaries, load-more)                    |
| `apps/web/src/app/(app)/assessment/page.tsx`                | Protected `/assessment` (wizard)                                         |
| `apps/web/src/app/(app)/assessment/history/page.tsx`        | Protected `/assessment/history`                                          |

## 4. Files Modified

| File                                                       | Change                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `apps/web/package.json`                                    | Added `react-hook-form`, `@hookform/resolvers`                                     |
| `apps/web/src/lib/api.ts`                                  | Added `assessmentApi` (startOrResume, saveDraft, submit, history) + `SubmitResult` |
| `apps/web/src/components/assessment/assessment-wizard.tsx` | Confirmation links to `/assessment/history`                                        |
| `apps/web/src/middleware.ts`                               | Added `/assessment` to `PROTECTED_ROUTES` (server-side protection)                 |
| `pnpm-lock.yaml`                                           | New dependencies                                                                   |

## 5. Database Changes

None.

## 6. Shared Package Changes

None. The web layer consumes existing `@fitness/config` option sets, `@fitness/types` (`Assessment`, `FitnessProfile`, `AssessmentVersionSummary`), and `@fitness/validation` schemas.

## 7. API Changes

None. Phase 2 endpoints (including `GET /history`) are consumed as-is via a new typed client wrapper.

## 8. Verification Results

| Check                                               | Result                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                         | 8/8 pass                                                                                          |
| `pnpm typecheck`                                    | 8/8 pass                                                                                          |
| `pnpm build`                                        | 1/1 (`/assessment`, `/assessment/history` + all API routes compiled)                              |
| Smoke — unauth `/assessment`, `/assessment/history` | 307 → `/login`                                                                                    |
| Smoke — authed `/assessment`, `/assessment/history` | 200 (render)                                                                                      |
| Smoke — submit → history data path                  | draft 200 → submit 200 → `GET /history` returns versioned profile (BMI 24.7, BMR 1770, TDEE 2744) |

Note: pages are `'use client'`; SSR shows the protected-layout loading placeholder and the wizard/history mount client-side (full interaction verifiable in the browser). Phase 2's 18/18 API suite already covers every endpoint the UI calls.

## 9. ADR Compliance

- **ADR-003 (UI)** — web uses shadcn primitives; no shared UI components; mobile untouched.
- **ADR-007 (Data fetching)** — TanStack Query (`useQuery`, `useMutation`, `useInfiniteQuery`) for server state; RHF for form state; validation via shared Zod (not re-implemented).
- **ADR-002** — UI talks only to `/api/v1/assessments/*`; authorization server-authoritative; Service + Repository layers unchanged and honored.
- **ADR-001** — code under `apps/web`; enums from `@fitness/config`.
- **FitnessProfile contract** — consumed read-only in the history view; not modified.

## 10. Architectural Decisions Followed

- Config-driven fields/steps keep wizard, validation, and DB in sync from one source (`@fitness/config`).
- Single RHF form over `AssessmentAnswers`; per-step gating via `trigger`; submit runs full resolver with jump-to-first-error.
- Autosave persists the whole answers object (server deep-merges).
- History uses cursor pagination (`useInfiniteQuery`) matching the Phase 2 `GET /history` contract.
- Post-submit confirmation + link to history (no separate results page beyond history).

## 11. Declared Deviations

- **Middleware** updated to protect `/assessment` (and, by prefix, `/assessment/history`) — a one-line consistency fix caught by the smoke (unauth previously returned 200 via client-guard only).
- **Body Metrics** collects canonical metric (cm/kg) directly; the `measurementSystem` selector is captured but imperial→metric input conversion UI is deferred (storage already canonical).
- **Build warning** (`process.version` unsupported in Edge Runtime) originates from `@supabase/supabase-js` in the Packet 002 auth `middleware.ts`; pre-existing, benign, unrelated to Phase 3.
- Relative to the prior (narrower) Phase 3 approval that excluded history, this phase **adds the history view** per the expanded scope.

## 12. Known Limitations

- Automated component/E2E tests (Playwright) remain deferred pending toolchain sign-off (§9.4-O); verification used live smokes + the Phase 2 API suite.
- Online-first only (no offline, per D4).
- No imperial unit-entry UI yet.
- History view surfaces a fixed set of profile fields per version; a full diff/compare view is future work.

## 13. Future Packet Impact

- **Enables:** the end-to-end user journey to produce and review a `FitnessProfile`; downstream Workout/Nutrition/AI packets consume it via `GET /api/v1/assessments/latest`.
- **Cross-packet contracts:** none introduced or modified (UI consumes existing contracts).
- **Breaking changes:** none. Middleware and API-client additions are additive.
- **Backward compatibility:** fully compatible; existing routes/behavior unchanged.
- **Migration work for future packets:** none.

## 14. Manual Verification Checklist

- [x] `pnpm lint` / `typecheck` / `build` pass
- [x] Unauth `/assessment` and `/assessment/history` → redirect to `/login`
- [x] Authed `/assessment` and `/assessment/history` render (200)
- [x] Submit → `GET /history` returns the versioned profile (API path the view uses)
- [ ] (Browser) Step through all sections; progress advances
- [ ] (Browser) Refresh mid-way → draft resumes; autosave persists
- [ ] (Browser) Review shows answers; Submit → confirmation → View history
- [ ] (Browser) History lists versions with profile summaries; Load more paginates

## 15. Suggested Next Phase

**Phase 4 — Mobile assessment wizard (online-first)** consuming the same API with bearer auth (ADR-003 native RN). Recommend confirming the test toolchain (§9.4-O) so a component/E2E suite can accompany the web + mobile wizards.

---

## Notes

- Local Supabase running (Studio `:54323`); web dev server at `http://localhost:3000`.
- Demo login for browser testing: `demo@fittracker.test` / `DemoPassw0rd!23` → `/assessment` (wizard) and `/assessment/history`.
- Nothing committed; all work is in the working tree pending review.
