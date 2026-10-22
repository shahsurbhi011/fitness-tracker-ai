# Packet 004 — Phase 3 Implementation Report (Web Workout Experience)

| Field            | Value                                                              |
| ---------------- | ------------------------------------------------------------------ |
| Packet           | 004 — Workout Engine                                               |
| Phase            | 3 — Web Workout Experience (UI)                                    |
| Spec             | `implementation/packets/004_Workout_Engine.md` v2.1.0 (§29)        |
| Plan             | `implementation/reviews/Packet_004_Phase_3_Implementation_Plan.md` |
| Status           | Complete — Awaiting manual architecture review                     |
| Date             | 2026-07-01                                                         |
| Engineer / Agent | Claude Code                                                        |
| Platform         | Web only (Web-First); mobile deferred                              |

---

## 1. Executive Summary

Phase 3 delivers the **web workout experience** over the completed Phase 2 API surface: a user can now generate, view, follow, complete, regenerate, and review their deterministic workout plan in the browser. Five screens (Dashboard, Active Plan, Session Detail, History, Version Detail) plus a regeneration dialog were built with Next.js App Router + shadcn/ui + TanStack Query, consuming only the seven approved Phase 2 endpoints.

All eight approved review decisions are honoured: (1) Vitest + Testing Library + jsdom adopted; (2) Dashboard and Active Plan kept as separate screens; (3) **`currentWeekIndex` is server-authoritative** — computed server-side and consumed by the UI, never calculated in the client; (4) session transitions are **one-way** (Scheduled → Completed/Skipped, no undo); (5) generation is **pessimistic**; (6) completion is **optimistic** with rollback; (7) history is **newest-first**; (8) internal engine metrics (quality/recovery scores, generator/engine version) are **never displayed**.

Verification is green: `pnpm lint` (8/8, zero warnings), `pnpm typecheck` (8/8), `pnpm test` (**74/74**, incl. 21 new Phase 3 tests), `pnpm build` (1/1 — 5 workout pages emitted), plus a live end-to-end smoke against the running app (protection, latest/sessions/complete/history, server `currentWeekIndex`).

**Out of scope and not implemented:** Mobile, AI, Analytics, Notifications, accessibility hardening, performance optimization, offline, deployment.

---

## 2. Scope Implemented

| Approved scope item               | Delivered                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| Workout Dashboard                 | `/workouts` — plan summary + current-week sessions + actions + guided empty states           |
| Active Workout Plan               | `/workouts/plan` — full 4-week program (separate screen, decision #2)                        |
| Session Detail View               | `/workouts/sessions/[id]` — day's prescription + completion                                  |
| Session Completion Flow           | complete/skip (optimistic, one-way — decisions #4, #6)                                       |
| Workout Regeneration Flow         | confirm dialog → generate (pessimistic — decision #5) → cache refresh                        |
| Workout History + Version History | `/workouts/history` (newest-first — decision #7) + `/workouts/history/[version]` (read-only) |
| React Query integration           | queries, mutations, cache keys, invalidation, optimistic updates                             |
| Route Protection                  | `/workouts` added to `PROTECTED_ROUTES`                                                      |
| Loading / Error / Empty states    | skeletons, guided empties, retryable errors on every screen                                  |

**Not implemented (out of scope):** Mobile, AI, Analytics, Notifications, accessibility hardening, performance optimization, offline support, deployment.

---

## 3. Files Created

**Screens (`apps/web/src/app/(app)/workouts/`):** `page.tsx` (Dashboard), `plan/page.tsx`, `sessions/[id]/page.tsx`, `history/page.tsx`, `history/[version]/page.tsx`.

**Components (`apps/web/src/components/workout/`):** `use-workout.ts` (hooks + cache keys + `invalidateWorkout`), `selectors.ts`, `status-badge.tsx`, `safety-disclaimer-banner.tsx`, `day-card.tsx`, `plan-week-view.tsx`, `current-plan-card.tsx`, `week-session-list.tsx`, `regenerate-dialog.tsx`, `workout-states.tsx`, `workout-history-list.tsx`, `version-detail-view.tsx`, `session-detail-view.tsx`, `workout-dashboard.tsx`, `active-plan-view.tsx`.

**UI primitive:** `apps/web/src/components/ui/skeleton.tsx`.

**Tests (`apps/web/src/components/workout/__tests__/`):** `test-utils.tsx` (+ fixtures), `selectors.test.ts`, `use-workout.test.tsx`, `current-plan-card.test.tsx`, `day-card.test.tsx`, `week-session-list.test.tsx`, `regenerate-dialog.test.tsx`, `workout-dashboard.test.tsx`.

**Tooling:** `apps/web/vitest.setup.ts` (jest-dom), this report.

## 4. Files Modified

| File                                                                 | Change                                                                                 |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `apps/web/src/lib/api.ts`                                            | Added `workoutApi` (7 endpoints) + `WorkoutPlanResult`/`WorkoutHistoryPage` types      |
| `apps/web/src/middleware.ts`                                         | Added `'/workouts'` to `PROTECTED_ROUTES`                                              |
| `apps/web/src/components/app-nav.tsx`                                | Added "Workouts" nav link                                                              |
| `apps/web/vitest.config.ts`                                          | jsdom-per-tsx, `globals: true` (TL auto-cleanup), automatic JSX runtime, setup file    |
| `apps/web/package.json`                                              | `@testing-library/{react,user-event,jest-dom}` + `jsdom` devDeps                       |
| **`apps/web/src/server/repositories/workout-session-repository.ts`** | **Added `firstScheduledWeek(planId)`** (decision #3)                                   |
| **`apps/web/src/server/services/workout-service.ts`**                | **`getLatest`/`generate` now return server-computed `currentWeekIndex`** (decision #3) |
| `apps/web/src/server/workout/__tests__/workout-service.test.ts`      | Updated fake + assertion for `currentWeekIndex`                                        |
| `pnpm-lock.yaml`                                                     | Testing Library + jsdom install                                                        |

No engines, RPC, migrations, ADRs, spec, Product Decisions, or prior packets were changed. No mobile changes.

---

## 5. Verification Results

| Check      | Command                 | Result                                                                                                                       |
| ---------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Lint       | `pnpm lint`             | ✅ 8/8, zero errors, zero warnings (determinism guard intact)                                                                |
| Typecheck  | `pnpm typecheck`        | ✅ 8/8 (strict + `noUncheckedIndexedAccess`)                                                                                 |
| Tests      | `pnpm test`             | ✅ **74 passed / 74** (18 files; 53 Phase 2 + 21 Phase 3)                                                                    |
| Build      | `pnpm build`            | ✅ 1/1; `/workouts`, `/workouts/plan`, `/workouts/history`, `/workouts/history/[version]`, `/workouts/sessions/[id]` emitted |
| Live smoke | running app + demo user | ✅ protection 307; latest/sessions/complete/history OK; server `currentWeekIndex`                                            |

Build warnings are pre-existing and benign (webpack cache size hint; `@supabase/supabase-js` Edge-runtime `process.version` note from the Packet 002 middleware). Deferred mobile app remains type-clean.

**Live end-to-end (demo user):** `currentWeekIndex=0` from the server, 4 week-0 sessions, session complete transition `scheduled → completed`, history `[1]`.

---

## 6. Decision Compliance

| #   | Decision                                      | Implementation                                                                                                                                                |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Vitest + Testing Library + user-event + jsdom | Adopted; jsdom matched per `*.test.tsx`; node suite (Phase 2) untouched                                                                                       |
| 2   | Dashboard and Active Plan separate            | `/workouts` (dashboard) and `/workouts/plan` (full program) are distinct screens                                                                              |
| 3   | `currentWeekIndex` server-authoritative       | `WorkoutService.getLatest`/`generate` compute it via `firstScheduledWeek`; UI reads `result.currentWeekIndex` and **never computes it** (no client heuristic) |
| 4   | One-way transitions, no undo                  | Completion controls disabled once terminal; no "uncomplete" path anywhere                                                                                     |
| 5   | Pessimistic generation                        | `useGeneratePlan` awaits the server, then invalidates plan+sessions+history                                                                                   |
| 6   | Optimistic completion                         | `useCompleteSession` patches the sessions cache, rolls back on error, invalidates on settle                                                                   |
| 7   | Newest-first history                          | `useWorkoutHistory` renders `WK-API-004` order (version desc) as-is                                                                                           |
| 8   | No internal engine metrics                    | UI renders goal/split/weeks/version/intensity + disclaimer only; a unit test asserts `generatorId`/quality/recovery never appear                              |

---

## 7. Screen & Flow Verification

- **Dashboard (A):** empty state → "Generate my plan" (or "Complete assessment" on generate 404); populated → plan summary + this-week sessions + Regenerate. Covered by `workout-dashboard.test.tsx`.
- **Active Plan (B):** week tabs (deload badge), day cards (exercises/warm-up/cooldown/cardio), disclaimer, session-status overlay.
- **Session Detail (C):** resolves the session from the latest plan (scans weeks — no per-session endpoint), one-way complete/skip with optimistic update; not-found and terminal states handled.
- **History (D):** newest-first infinite list; empty/error/loading states.
- **Version Detail (E):** read-only past version from the history cache (fetches further pages until found); no completion actions.
- **Regenerate (F):** confirm dialog → pessimistic generate → invalidate all workout queries; 404 (no assessment) handled.

---

## 8. React Query & State

- **Cache keys:** `['workout','plan','latest']`, `['workout','sessions', week]`, `['workout','history']`, plus per-session `['workout','session', id]` in the detail view.
- **NOT_FOUND → null:** `useLatestPlan` maps only `NOT_FOUND` to a plan-less state (`retry:false`); all other codes surface as errors (unit-tested).
- **Invalidation:** `invalidateWorkout` refreshes plan + all sessions + history after generation.
- **Server state** lives in React Query; **local UI state** (`useState`) for dialog open + active week; **no forms**, **no global store**; the only derived join (session ↔ day) is a pure selector — `currentWeekIndex` is not derived (server-owned).

---

## 9. Deviations

1. **Server addition for `currentWeekIndex` (decision #3, mandated).** Phase 2's `/plan/latest` and `/plan/generate` did not expose a current week; the plan flagged it as a client heuristic. The review made it **server-authoritative**, so `WorkoutService.getLatest`/`generate` now return a `currentWeekIndex` computed by the new `WorkoutSessionRepository.firstScheduledWeek` (lowest week with a `scheduled` session, else 0). This is a derived **read** value — no engine, generation, business-logic, migration, or Product-Decision change; determinism preserved. It is the one intentional touch to the Phase 2 surface, required to satisfy decision #3.
2. **Session Detail resolves by scanning weeks.** With no per-session GET endpoint (by design), the detail view loads the latest plan and scans its weeks' sessions to find the id. Deterministic and bounded (≤ `weeks` fetches); performance optimization is out of scope.
3. **Minimal in-house dialog/skeleton** (no new Radix deps) — a plain modal + a shadcn-style `Skeleton`. Full accessibility hardening is out of scope.

No deviation changes Packet 004 architecture, the pipeline, Product Decisions, or engine determinism.

---

## 10. Risks

| #   | Risk                                               | Severity | Mitigation                                                                   |
| --- | -------------------------------------------------- | -------- | ---------------------------------------------------------------------------- |
| R1  | Cache staleness after regenerate                   | Low      | Single `invalidateWorkout` invalidates plan+sessions+history; unit-covered   |
| R2  | Optimistic completion desync (409)                 | Low      | Rollback + invalidate-on-settle; unit-tested rollback                        |
| R3  | Version-detail deep link beyond first history page | Low      | Auto-fetches further pages until found; not-found panel otherwise            |
| R4  | Session-detail week scan latency                   | Low      | ≤4 fetches; perf tuning is a later phase                                     |
| R5  | Local env for dev server                           | Ops-only | App needs `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`; documented; not a code risk |

---

## 11. Future Packet Impact

- **Packet 007 (AI):** an AI generator remains behind the `WorkoutGenerator` seam; the UI is generator-agnostic (renders the same `WorkoutPlanVersion` contract) — no UI change needed.
- **Packet 008 (Analytics):** richer per-set logging extends `WorkoutSession`/prescriptions additively; `DayCard`/`SessionDetail` structure accommodates it without redesign.
- **Mobile (post-MVP):** consumes the same seven endpoints + `currentWeekIndex`; the shared contracts and API client patterns transfer.
- No breaking changes; deterministic/server-authoritative behaviour preserved.

---

## 12. Outstanding Work

- **Phase 4 (not started, not approved):** mobile workout experience (deferred by Web-First).
- **Accessibility hardening & performance optimization:** explicitly deferred (baseline semantics only in Phase 3).
- **Dedicated testing phase:** live full-stack e2e (running server + real auth) beyond the smoke performed here.
- **⚠ Product sign-offs** (unchanged from Phase 2): contraindication mappings, intensity caps, cardio/deload params, disclaimer legal copy — gate production, not this build.
- **Local dev env:** consider adding `apps/web/.env.local` (or documenting the required `NEXT_PUBLIC_SUPABASE_*` vars) for contributor onboarding.

---

## 13. Recommendation

Phase 3 is complete, verified, and the workout experience is usable end-to-end on web. **Recommend manual architecture review, then (when the Web MVP is deemed production-ready) planning the deferred mobile experience** per the Web-First strategy — not before. Any follow-up should preserve the server-authoritative `currentWeekIndex`, one-way completion, and the decision-#8 metric-hiding rule, and must not surface internal engine internals or alter deterministic behaviour.

---

**Phase 3 complete. Stopping as instructed. Phase 4 not begun. No commit, no tag. Awaiting manual architecture review.**
