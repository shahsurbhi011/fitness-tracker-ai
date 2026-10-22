# Packet 004 — Phase 3 Implementation Plan (Web Workout Experience)

| Field          | Value                                                                          |
| -------------- | ------------------------------------------------------------------------------ |
| Packet         | 004 — Workout Engine                                                           |
| Phase          | 3 — Web Workout Experience (UI)                                                |
| Document type  | Engineering Implementation Plan (planning only — no code)                      |
| Spec of record | `implementation/packets/004_Workout_Engine.md` v2.1.0 (§29 Web Requirements)   |
| Depends on     | Phase 1 (data) + Phase 2 (engines, services, **7 APIs**) — complete & verified |
| Platform       | **Web only** (Web-First); mobile deferred                                      |
| Status         | Draft for architecture review — **implementation NOT approved**                |
| Date           | 2026-07-01                                                                     |
| Author         | Claude Code                                                                    |

> This document specifies **how** the Phase 3 web UI will be built. It introduces **no new product/business behaviour**, changes **no Product Decisions**, does **not** redesign Packet 004, and consumes **only the approved Phase 2 APIs**. The workout engine remains deterministic and server-authoritative; the UI is a thin, read-mostly client over the existing endpoints.

---

# 1. Executive Summary

**Purpose.** Phase 3 delivers the web experience that lets an authenticated user **generate, view, follow, complete, regenerate, and review** their deterministic workout plan — the missing front end for the fully-built Phase 2 backend. Today the engine is API-complete but headless; Phase 3 makes it usable in the browser.

**Relationship to Phase 2.** Phase 2 produced the `WorkoutService` + seven `/api/v1` endpoints (`WK-API-001…007`). Phase 3 adds **no server logic** — it is a pure client layer (Next.js App Router pages + shadcn/ui + TanStack Query) calling those endpoints, plus one middleware line to protect `/workouts`. All generation, safety, versioning, and session materialization already happen server-side; the UI only reads results and triggers `generate`/`complete`.

**Expected user outcomes.**

- A user who has completed the Fitness Assessment can generate a personalized plan in one click and see a 4-week program (days → exercises → sets × reps × rest × RIR, warm-up/cooldown, cardio, deload week), with the safety disclaimer and any low-intensity/clearance state clearly shown.
- They can open a day's session, mark it **complete** or **skipped**, and see status persist.
- They can **regenerate** (e.g., after a new assessment) → a new immutable version, with prior versions preserved in **history**.
- Users without a plan or assessment get clear, guided empty states rather than errors.

---

# 2. Scope

## 2.1 In scope (exactly)

1. **Workout Dashboard** (`/workouts`) — landing: current-plan summary + current-week sessions + primary actions + empty/guided states.
2. **Active Workout Plan** (`/workouts/plan`) — full 4-week program view (all days, prescriptions, warm-up/cooldown, cardio, deload marker, disclaimer).
3. **Session Detail View** (`/workouts/sessions/[id]`) — one day's workout + completion controls.
4. **Session Completion Flow** — complete / skip via `WK-API-006` (optimistic).
5. **Workout Regeneration Flow** — confirm dialog → `WK-API-001` → cache refresh.
6. **Workout History** + **Workout Plan Version History** (`/workouts/history`, `/workouts/history/[version]`) — paginated version list + read-only past-version detail (`WK-API-004`).
7. **React Query integration** — queries, mutations, cache keys, invalidation.
8. **Route Protection** — add `/workouts` to `PROTECTED_ROUTES`.
9. **Loading / Error / Empty states** across all screens (skeletons + guided empties).

## 2.2 Explicitly NOT in scope

- Mobile UI (Web-First).
- AI (Packet 007), Analytics dashboards (Packet 008), Notifications.
- Accessibility **hardening** (baseline semantic markup only; no full WCAG audit).
- Performance optimization / bundle tuning, offline support, production deployment.
- New server logic, new endpoints, or changes to engines/services/RPC/migrations.
- Exercise Library browser screen (the `/exercises` endpoint exists but no Phase 3 screen consumes it — exercise names are embedded in prescriptions).
- Any change to ADRs, architecture, PRD, design, foundation, Product Decisions, prior packets, or the Packet 004 spec.

---

# 3. Screen Architecture

All screens live under the existing protected `(app)` route group and reuse `AppShell`/`(app)/layout.tsx`, `components/ui/*` (shadcn), `context/auth-context`, and the `src/lib/api.ts` client (extended with a `workouts` section). All data comes from the seven Phase 2 endpoints.

| #   | Screen                     | Route                         | Protected       |
| --- | -------------------------- | ----------------------------- | --------------- |
| A   | Workout Dashboard          | `/workouts`                   | ✅              |
| B   | Active Workout Plan        | `/workouts/plan`              | ✅              |
| C   | Session Detail             | `/workouts/sessions/[id]`     | ✅              |
| D   | Workout History (versions) | `/workouts/history`           | ✅              |
| E   | Version Detail (read-only) | `/workouts/history/[version]` | ✅              |
| F   | Regenerate confirmation    | dialog (no route)             | ✅ (within A/B) |

### A. Workout Dashboard — `/workouts`

- **Purpose.** Entry point: show whether a plan exists, summarize it, surface this week's sessions with quick completion, and expose primary actions.
- **Required data.** `GET /workouts/plan/latest` → `{ plan, version }` (treat `NOT_FOUND` as "no plan"); `GET /workouts/sessions?week={currentWeekIndex}` → `{ sessions }`.
- **Actions.** Generate plan (if none) → `WK-API-001`; Regenerate (dialog → `WK-API-001`); navigate to Active Plan / Session Detail / History; complete a session inline (optional shortcut → `WK-API-006`).
- **States.** No assessment → guide to `/assessment`; assessment but no plan → "Generate your plan" CTA; plan present → summary + week snapshot.

### B. Active Workout Plan — `/workouts/plan`

- **Purpose.** Full program: all 4 weeks, each training day with its exercises (`sets × repRange × restSeconds × RIR`), warm-up/cooldown, cardio blocks, deload-week indicator, and the safety disclaimer / low-intensity banner.
- **Required data.** `GET /workouts/plan/latest` (uses `version.schedule: PlanWeek[]`). Optionally `GET /workouts/sessions?week=` per selected week to overlay completion status.
- **Actions.** Select week (tabs); open a day → Session Detail; Regenerate (dialog).
- **States.** Loading skeleton; no plan → redirect/link to Dashboard empty state.

### C. Session Detail — `/workouts/sessions/[id]`

- **Purpose.** Show a single day's prescription and let the user mark it complete/skipped.
- **Required data.** `GET /workouts/plan/latest` (to resolve the day's `PlanDay` content) **+** `GET /workouts/sessions?week={weekIndex}` (to resolve the session `id`, its `status`, and `(weekIndex, dayIndex)`). The route `[id]` is the `WorkoutSession.id`; the client maps `session → (weekIndex, dayIndex) → version.schedule[week].days[day]` for exercise content.
- **Actions.** Mark **Complete** / **Skip** → `WK-API-006` (`?status=completed|skipped`); back to plan.
- **States.** Loading; not-found (session id not in current plan) → error/empty; already terminal → controls disabled with status shown.

### D. Workout History (Version History) — `/workouts/history`

- **Purpose.** List every immutable plan version (newest first) with version number, goal/split, created date, deload/weeks summary.
- **Required data.** `GET /workouts/plan/history?limit=&cursor=` → `{ versions: WorkoutPlanVersion[], nextCursor }` (each item carries the full `schedule` + `safety` snapshot).
- **Actions.** Load more (infinite); open a version → Version Detail.
- **States.** Loading skeleton; empty ("no versions yet"); error + retry.

### E. Version Detail (read-only) — `/workouts/history/[version]`

- **Purpose.** Read-only view of a past version's full schedule (no completion actions — history is immutable).
- **Required data.** The version snapshot from the history query cache (find by `version`); if not in cache (deep page / direct link), fetch pages of `WK-API-004` until found. **No new endpoint** (there is no per-version GET; snapshots are complete in history items).
- **Actions.** Back to history.
- **States.** Loading; not-found (version beyond available) → empty; error.

### F. Regenerate confirmation — dialog

- **Purpose.** Prevent accidental regeneration; explain that a **new immutable version** is created and the previous one is preserved in history (manual regeneration only — PD-PZ-03).
- **Required data.** none.
- **Actions.** Confirm → `WK-API-001`; Cancel → close.

---

# 4. Navigation Flow

All routes require auth (redirect to `/login` otherwise).

**4.1 First workout generation**

```
/assessment (submitted) ──▶ /workouts (empty: "Generate plan")
      └─ if no assessment ──▶ guide ──▶ /assessment
/workouts ──[Generate]──▶ POST /plan/generate ──▶ plan cached ──▶ /workouts (populated)
```

**4.2 Returning user**

```
/dashboard ──▶ /workouts ──▶ GET /plan/latest (cached)
        ├─▶ /workouts/plan (full 4-week program)
        └─▶ this week's sessions (GET /sessions?week=)
```

**4.3 Session completion**

```
/workouts ─or─ /workouts/plan ──▶ open day ──▶ /workouts/sessions/[id]
   [Complete] ─▶ POST /sessions/[id]/complete?status=completed ─▶ optimistic status=completed
   [Skip]     ─▶ POST /sessions/[id]/complete?status=skipped    ─▶ optimistic status=skipped
   back ──▶ /workouts (session list reflects new status)
```

**4.4 Workout regeneration**

```
/workouts ─or─ /workouts/plan ──[Regenerate]──▶ RegenerateDialog
   [Confirm] ─▶ POST /plan/generate ─▶ new version N+1
        ─▶ invalidate [plan latest] + [sessions *] + [history]
        ─▶ /workouts shows version N+1; version N now in history
```

**4.5 History browsing**

```
/workouts ──▶ /workouts/history (GET /plan/history, infinite)
        ──[open version]──▶ /workouts/history/[version] (read-only schedule)
        ──[load more]──▶ next cursor page
```

---

# 5. React Query Strategy

Uses the existing `QueryClientProvider` (`components/providers.tsx`). Query-key convention mirrors assessments (`['assessment','history']`). All fetchers are typed methods added to `src/lib/api.ts` (`api.workouts.*`).

| Screen  | Query / Mutation                                                       | Cache key                      | Invalidation / Update                                                                                       | Refetch                           | Update model                                                      |
| ------- | ---------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------- |
| A, B, C | `getLatestPlan()`                                                      | `['workout','plan','latest']`  | invalidated by generate                                                                                     | on mount / window focus (default) | —                                                                 |
| A, C    | `getSessions(week)`                                                    | `['workout','sessions', week]` | invalidated by generate; **optimistically updated** by complete                                             | on mount                          | optimistic (complete/skip)                                        |
| D       | `getHistory()` (infinite)                                              | `['workout','history']`        | invalidated by generate                                                                                     | on mount                          | —                                                                 |
| E       | reads from `['workout','history']` cache; falls back to fetching pages | `['workout','history']`        | —                                                                                                           | as needed                         | —                                                                 |
| A, B, F | `generatePlan()` (mutation)                                            | —                              | **invalidate** `['workout','plan','latest']`, `['workout','sessions']` (all weeks), `['workout','history']` | —                                 | **pessimistic** (await server, then refetch)                      |
| A, C    | `completeSession(id, status)` (mutation)                               | —                              | on settled: invalidate `['workout','sessions', week]`                                                       | —                                 | **optimistic** (patch session status in cache; rollback on error) |

- **NOT_FOUND handling:** `getLatestPlan` maps `ApiClientError(code='NOT_FOUND')` → `null` (a plan-less state, not an error); `retry: false` for that query so a missing plan doesn't retry-storm.
- **Stale-while-revalidate:** default `staleTime` short (e.g. 30s) for plan/sessions; history can be longer. (Config values are tuning, not behaviour — no product decision.)
- **Generate = pessimistic:** generation is deterministic and cheap server-side but creates a version; we await the `{plan, version}` response, then invalidate to guarantee the UI reflects the persisted truth (avoids inventing a client-side plan).
- **Complete = optimistic:** immediate status flip in `['workout','sessions', week]`, rollback on error, invalidate on settle.

---

# 6. State Management

| Category           | What                                                                                                                                                                                                                                                        | Owner                                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Server state**   | plan+version, sessions per week, version history                                                                                                                                                                                                            | **TanStack Query** cache (single source of truth)       |
| **Local UI state** | selected week tab, regenerate-dialog open, expanded day, per-session button pending                                                                                                                                                                         | `useState` in the owning screen/component               |
| **Form state**     | none — no forms in Phase 3 (completion = buttons; regenerate = confirm dialog). No React Hook Form needed                                                                                                                                                   | —                                                       |
| **Derived state**  | `hasPlan` (latest ≠ null), `hasAssessment` (from generate 404 vs plan), `currentWeekIndex` (first week with a `scheduled` session, else 0), per-day completion status (join sessions ↔ schedule by `(weekIndex, dayIndex)`), deload weeks (`week.isDeload`) | pure selectors/`useMemo` in components (no extra store) |

No global client store (Redux/Zustand) is introduced — server state lives in React Query, UI state is local. Consistent with ADR-007 and the assessment screens.

---

# 7. Component Architecture

Location: screens under `apps/web/src/app/(app)/workouts/**`; reusable pieces under `apps/web/src/components/workout/**`. All presentational components are server-data-agnostic (receive typed props); data fetching happens in screen-level client components (`'use client'`).

| Component                                             | Responsibility                                             | Key props                                  | Local state              | Children                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `WorkoutDashboardPage`                                | Orchestrate dashboard queries + actions                    | —                                          | dialog open, currentWeek | `CurrentPlanCard`, `WeekSessionList`, `GenerateWorkoutButton`, `RegenerateDialog`, empty/loading/error |
| `CurrentPlanCard`                                     | Summarize plan (goal, split, weeks, version, safety badge) | `plan`, `version`                          | —                        | `SafetyDisclaimerBanner`                                                                               |
| `WeekSessionList`                                     | List current week's sessions with status + quick complete  | `sessions`, `onComplete`                   | —                        | `SessionRow`                                                                                           |
| `SessionRow`                                          | One session summary + status chip + link                   | `session`, `dayLabel`                      | pending                  | —                                                                                                      |
| `PlanWeekView`                                        | Render one/all weeks of the schedule                       | `schedule`, `sessions?`, `readOnly`        | selected week            | `WeekTabs`, `DayCard`                                                                                  |
| `WeekTabs`                                            | Week selector incl. deload badge                           | `weeks`, `active`, `onChange`              | —                        | —                                                                                                      |
| `DayCard`                                             | One day: exercises, cardio, warm-up/cooldown               | `day`, `status?`                           | expanded                 | `PrescriptionRow`, `CardioRow`, `WarmupCooldown`                                                       |
| `PrescriptionRow`                                     | One exercise line (`sets × reps × rest @RIR`)              | `prescription`                             | —                        | —                                                                                                      |
| `SessionDetailView`                                   | A day's session + completion controls                      | `day`, `session`                           | pending                  | `PrescriptionRow`, `CompletionControls`                                                                |
| `CompletionControls`                                  | Complete / Skip buttons + state                            | `session`, `onComplete`, `onSkip`          | —                        | —                                                                                                      |
| `WorkoutHistoryList`                                  | Infinite version list                                      | — (queries)                                | —                        | `VersionCard`, load-more                                                                               |
| `VersionCard`                                         | One version summary                                        | `version`                                  | —                        | —                                                                                                      |
| `VersionDetailView`                                   | Read-only past version schedule                            | `version`                                  | —                        | `PlanWeekView (readOnly)`                                                                              |
| `RegenerateDialog`                                    | Confirm regeneration                                       | `open`, `onConfirm`, `onCancel`, `pending` | —                        | shadcn `Dialog`                                                                                        |
| `SafetyDisclaimerBanner`                              | Disclaimer + low-intensity/clearance notice                | `safety`                                   | —                        | —                                                                                                      |
| `GenerateWorkoutButton`                               | Generate CTA + pending                                     | `onGenerate`, `pending`, `disabled`        | —                        | —                                                                                                      |
| `WorkoutEmptyState` / `WorkoutErrorState` / skeletons | Empty/error/loading UX                                     | `variant`, `onRetry?`                      | —                        | shadcn `Skeleton`                                                                                      |

---

# 8. Session Completion Flow

`WorkoutSession.status` transitions are **server-authoritative** via `WK-API-006`; the client only requests a transition and reflects the result.

- **Complete.** `POST /workouts/sessions/{id}/complete?status=completed` → server sets `status='completed'`, `completedAt=now`. Client: optimistic patch of the session in `['workout','sessions', week]` → `completed`; on success keep; on settle invalidate that week.
- **Skip.** Same endpoint with `?status=skipped` → `status='skipped'`, `completedAt=null`. Same optimistic pattern.
- **Cancel.** No server call — closes the dialog / navigates away; no state change (there is no "uncomplete" endpoint in Phase 2, so completion is one-way in MVP; the UI does not offer un-completing).
- **State-change timing.** The `WorkoutSession` row changes **only** when the server responds success to `WK-API-006`. The optimistic cache flip is a UI preview; a `409 CONFLICT` (already terminal) or other error **rolls back** the optimistic update and shows a toast, then refetches the week to show the true status.
- **Error handling.** `404` (session not owned / not found) → error toast + refetch; `409` (already completed/skipped) → toast "already recorded" + refetch (reconcile); network/`500` → rollback + retry affordance.

---

# 9. Workout Regeneration Flow

- **Confirmation.** `RegenerateDialog` explains a new immutable version is created and the current one is retained in history (PD-PZ-03 manual-only; PD-VER-02 each generation = new version).
- **API sequence.** Confirm → `generatePlan()` mutation → `POST /workouts/plan/generate` → `{ plan, version }` (server: eligibility → deterministic generation → `fn_generate_workout_plan_v1` → new version N+1 + fresh `scheduled` sessions).
- **Version creation.** Entirely server-side/atomic (Phase 1/2). Client receives the new version.
- **History update.** Invalidate `['workout','history']` → previous version now appears as a history entry.
- **Active plan update.** Invalidate `['workout','plan','latest']` and all `['workout','sessions', *]` → dashboard/plan re-render version N+1; the current week resets to the new version's `scheduled` sessions.
- **Failure.** `404` (no assessment) → close dialog, route/guide to `/assessment`; `500` → keep current plan, show retryable error; nothing is mutated on failure (server aborts the transaction).

---

# 10. Error Handling

`src/lib/api.ts` already throws `ApiClientError { code, message, status }`. Screens map codes to UX:

| Condition                 | Source               | UI behaviour                                                             | User message                              | Retry                         |
| ------------------------- | -------------------- | ------------------------------------------------------------------------ | ----------------------------------------- | ----------------------------- |
| Not authenticated         | 401 anywhere         | middleware redirects to `/login`; client also treats 401 as session loss | "Please sign in again."                   | re-login                      |
| No plan yet               | 404 on `plan/latest` | **empty state, not error** (mapped to `null`)                            | "You don't have a workout plan yet."      | Generate CTA                  |
| No assessment             | 404 on `generate`    | guided empty                                                             | "Complete your fitness assessment first." | link to `/assessment`         |
| Session already recorded  | 409 on complete      | rollback optimistic + reconcile                                          | "This session was already recorded."      | auto-refetch                  |
| Session/version not found | 404 on detail        | empty/not-found panel                                                    | "We couldn't find that session/version."  | back link                     |
| Server/unknown            | 500 / network        | error state                                                              | "Something went wrong."                   | Retry button (refetch/mutate) |
| Validation (week param)   | 400                  | guarded client-side; shouldn't surface                                   | —                                         | —                             |

No raw server messages beyond the safe envelope `message` are shown; no sensitive health data appears in errors (server already guarantees this).

---

# 11. Loading & Empty States

**Loading (skeletons via shadcn `Skeleton`):**

- Dashboard: plan-card skeleton + 3–4 session-row skeletons.
- Active Plan: week-tabs skeleton + day-card skeletons.
- Session Detail: prescription-row skeletons + disabled controls.
- History: version-card skeletons; "load more" spinner for `fetchNextPage`.

**Empty states:**

- No assessment → illustration + "Complete your fitness assessment" → `/assessment`.
- Assessment, no plan → "Generate your first workout plan" → Generate.
- History empty → "No previous versions yet — your first plan will appear here after you regenerate."
- Session with no exercises (safety-dropped edge) → "This day has no prescribed exercises" + disclaimer note.

**Error states:** inline panel with message + Retry (re-runs the failed query/mutation).

Skeletons are used for first loads; background refetches keep stale content visible (no full-screen spinners on refetch).

---

# 12. Security

- **Route protection.** Add `'/workouts'` to `PROTECTED_ROUTES` in `apps/web/src/middleware.ts` (the single required server change) — mirrors `/assessment`. Middleware redirects unauthenticated users to `/login` before any workout page renders.
- **Ownership validation.** Enforced **server-side** by RLS + `current_profile_id()` (Phase 1/2). Every endpoint is owner-scoped; cross-user ids return `NOT_FOUND`. The client never filters by owner and never trusts client-held ids.
- **Authorization assumptions.** All seven endpoints require a valid session (`withApi({ auth: true })`); the browser presents httpOnly Supabase cookies via `@supabase/ssr` (Packet 002). No tokens in JS.
- **Client responsibilities.** Send credentialed requests through `src/lib/api.ts`; treat `401` as re-auth; render only data returned for the current user; never construct or expose other users' resource ids.

---

# 13. Testing Strategy

Framework: **Vitest** (already adopted). Component/hook tests need a browser-like env — add `jsdom` + `@testing-library/react` + `@testing-library/user-event` as web devDependencies and a `vitest` `environment: 'jsdom'` override for `*.test.tsx` (config-only; keeps the Phase 2 node suite intact). API is **mocked** at the `src/lib/api.ts` boundary (no live server in unit/component tests).

| Layer                            | Focus                                                                                                                                              | Approx. count |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Unit (selectors/mappers)         | `currentWeekIndex`, session↔day join, deload/derived flags, NOT_FOUND→null mapping                                                                 | 8–12          |
| Component                        | `PrescriptionRow`, `DayCard`, `CurrentPlanCard`, `SafetyDisclaimerBanner`, `CompletionControls`, empty/error/skeleton                              | 16–24         |
| React Query hooks                | `getLatestPlan` (incl. NOT_FOUND→null), `getSessions`, `getHistory` infinite, `generatePlan` invalidation, `completeSession` optimistic + rollback | 10–14         |
| Integration (screen, mocked api) | Dashboard empty→generate→populated; Session complete flow; Regenerate flow; History load-more                                                      | 8–12          |
| Navigation                       | protected redirect, dashboard→plan→session→history routing, version detail deep-link fallback                                                      | 5–8           |

Approx total: **~50–70 tests**. (Full end-to-end against a live server + real auth remains part of the later dedicated testing phase — out of Phase 3 scope.)

---

# 14. Risks

- **UI ↔ cache consistency on regenerate.** If any of `plan/latest`, `sessions[*]`, or `history` is not invalidated, the UI shows a stale version. _Mitigation:_ a single `invalidateWorkout()` helper invalidating all three keys, called from the generate mutation `onSettled`.
- **Optimistic completion divergence.** A `409` (already recorded elsewhere) can desync. _Mitigation:_ rollback + invalidate-on-settle reconciliation; completion is one-way in MVP.
- **`currentWeekIndex` semantics.** There is no calendar scheduling (PD-SCH-01), so "current week" is a client heuristic (first week with a scheduled session). _Mitigation:_ document it as a display convenience; default to week 0; never persist it.
- **Version-detail deep links.** A version beyond the first history page isn't in cache on direct navigation. _Mitigation:_ fetch history pages until the version is found or exhausted; show not-found if absent. (No per-version endpoint exists — intentional.)
- **NOT_FOUND-as-empty coupling.** Treating `plan/latest` 404 as empty must not mask real errors. _Mitigation:_ map **only** `code==='NOT_FOUND'` to null; all other codes → error state.
- **High per-slot set counts (engine display).** The deterministic VolumeEngine can assign large single-slot set counts (e.g. `6×`); this is existing Phase 2 behaviour (⚠ tuning), not a UI concern. _Mitigation:_ display as-is; note for the values sign-off, do not "fix" in the UI (no client business logic).
- **Future extensibility.** Session detail derives content from `plan/latest` + `sessions?week`; if per-set logging (Packet 008) arrives, the session model extends additively — the component structure (DayCard/PrescriptionRow) accommodates it without redesign.

---

# 15. Deliverables

## 15.1 Source files (created)

**Screens (`apps/web/src/app/(app)/workouts/`):**
`page.tsx` (Dashboard A), `plan/page.tsx` (B), `sessions/[id]/page.tsx` (C), `history/page.tsx` (D), `history/[version]/page.tsx` (E). (Optionally a `layout.tsx` for a workouts sub-nav.)

**Components (`apps/web/src/components/workout/`):**
`current-plan-card.tsx`, `week-session-list.tsx`, `session-row.tsx`, `plan-week-view.tsx`, `week-tabs.tsx`, `day-card.tsx`, `prescription-row.tsx`, `cardio-row.tsx`, `warmup-cooldown.tsx`, `session-detail-view.tsx`, `completion-controls.tsx`, `workout-history-list.tsx`, `version-card.tsx`, `version-detail-view.tsx`, `regenerate-dialog.tsx`, `safety-disclaimer-banner.tsx`, `generate-workout-button.tsx`, `workout-states.tsx` (empty/error/skeletons).

**Data/hooks (`apps/web/src/components/workout/` or `src/lib`):**
extend `src/lib/api.ts` with `api.workouts.{getLatest,getById,getHistory,getSessions,completeSession,generate}`; `use-workout-queries.ts` (query/mutation hooks + `invalidateWorkout` + cache keys); small pure selectors module (`workout-selectors.ts`).

**Tests:** co-located `*.test.tsx` / `*.test.ts` for the above (component + hook + selector + navigation).

**Tooling:** Vitest jsdom override + `@testing-library/*` devDependencies (config/package changes only).

## 15.2 Modified files

- `apps/web/src/middleware.ts` — add `'/workouts'` to `PROTECTED_ROUTES`.
- `apps/web/src/lib/api.ts` — add the `workouts` client section + result types (import from `@fitness/types`).
- `apps/web/vitest.config.ts` / `apps/web/package.json` — jsdom env + Testing Library devDeps.
- (Optional) dashboard nav / `(app)/layout.tsx` — add a "Workouts" nav link.

**Not modified:** engines, services, repositories, routes, migrations, shared packages' logic, ADRs, spec, Product Decisions, prior packets. No mobile changes.

## 15.3 Report

`implementation/reports/Packet_004_Phase_3_Report.md` (enterprise format: summary, scope, files, verification `lint/typecheck/build/test`, screen/flow verification, deviations, risks, future-packet impact, outstanding work, recommendation).

---

# 16. Exit Criteria

1. All six screens/flows (A–F) implemented and reachable; `/workouts` protected in middleware.
2. UI consumes **only** the seven Phase 2 endpoints via `src/lib/api.ts`; **no new server logic**.
3. React Query keys + invalidation implemented; regenerate refreshes plan+sessions+history; completion is optimistic with rollback.
4. Loading (skeletons), empty (guided: no-assessment / no-plan / no-history), and error (retry) states present on every screen.
5. Safety disclaimer + low-intensity/clearance state surfaced with the plan.
6. `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` all green; deferred mobile app remains type-clean.
7. Component/hook/selector/navigation tests pass (~50–70).
8. No AI, analytics, notifications, mobile, offline, a11y-hardening, or perf work performed.
9. Phase 3 report produced.

---

# 17. Recommendation

**Readiness: ready to implement.** Phase 2 provides a complete, verified API surface and typed domain contracts; the web stack (App Router, shadcn/ui, TanStack Query, AuthContext, `src/lib/api.ts`, middleware protection) is already established by Packets 002–003, so Phase 3 is largely assembly of well-understood patterns over stable endpoints.

**Potential blockers (all minor / decidable at kickoff):**

- Confirm the **Testing Library + jsdom** addition for `*.test.tsx` (component tests) — recommended; keeps Phase 2's node suite untouched.
- Confirm whether Dashboard (A) and Active Plan (B) should be **one screen** or two — this plan keeps them separate per the scope list; they can be merged if preferred.
- `currentWeekIndex` heuristic and one-way completion (no "uncomplete") are UI conventions derived from existing behaviour — confirm acceptable (no product change).

**Implementation estimate (relative):** Medium. Weight is in the plan/day/session rendering components and the React Query wiring (queries + invalidation + optimistic completion). Screens are read-mostly; only two mutations (generate, complete). No forms, no new backend. Suggested order: `api.ts` + hooks → Dashboard (A) + empty/generate → Active Plan (B) + Session Detail (C) + completion → Regenerate (F) → History (D) + Version Detail (E) → states polish → tests → report.

**Constraints honoured:** no Packet 004 redesign, no Product Decision changes, no new business behaviour, consumes only approved Phase 2 APIs, deterministic/server-authoritative behaviour preserved, Web-First (web only; mobile deferred).

---

**End of Phase 3 Implementation Plan. Planning only — no code written, no files modified beyond creating this document. Phase 3 implementation remains NOT approved; awaiting architecture review.**
