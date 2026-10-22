# Packet 004 — Phase 4 Implementation Plan (Web Hardening & Production Validation)

| Field          | Value                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Packet         | 004 — Workout Engine                                                                             |
| Phase          | 4 — Accessibility, Performance, Security, E2E, QA, Production Readiness                          |
| Document type  | Engineering Implementation Plan (planning only — no code)                                        |
| Spec of record | `implementation/packets/004_Workout_Engine.md` v2.1.0 (§30–§36)                                  |
| Depends on     | Phases 1–3 complete & verified (data, engine/API, web UI)                                        |
| Platform       | **Web only** (Web-First step 4: "Web testing & production validation"). Mobile remains deferred. |
| Status         | Draft for architecture review — **implementation NOT approved**                                  |
| Date           | 2026-07-01                                                                                       |
| Author         | Claude Code                                                                                      |

> This is the **hardening/validation** phase for the web Workout Experience. It adds **no features**, changes **no architecture**, does **not** redesign the engine, and changes **no Product Decisions**. It audits, verifies, and closes the quality gaps that Phases 2–3 explicitly deferred (accessibility hardening, performance, E2E, production readiness), and documents the `⚠` product sign-offs that gate production. All work targets the existing Phase 3 screens and Phase 2 APIs.

---

# 1. Accessibility Audit

**Standard:** WCAG 2.1 AA (Design System / spec §31, `WK-A11Y-001`). **Surface:** the five Phase 3 workout screens + the components they reuse; core flows (auth, assessment) are re-checked for regressions only.

**Tooling:** `eslint-plugin-jsx-a11y` (static, CI), `@axe-core/playwright` (automated scans in E2E), and manual keyboard + screen-reader passes (VoiceOver/NVDA).

**Audit targets & expected remediations (no new UI, only a11y correctness):**

- **Keyboard navigation & focus:** every interactive element reachable/operable by keyboard; visible focus rings (already via shadcn `focus-visible`). `RegenerateDialog` needs a **focus trap**, `Escape`-to-close, `aria-labelledby`/`aria-describedby`, and **focus return** to the trigger (currently a minimal modal).
- **Week tabs (`PlanWeekView`):** promote to a proper `tablist`/`tab`/`tabpanel` with **arrow-key** navigation, `aria-selected`, and `aria-controls` (currently `role="tab"` buttons without a panel relationship or roving tabindex).
- **Semantic structure:** exercise prescriptions rendered as lists/`dl` with programmatic name/summary association; correct heading hierarchy (`h1`→`h2`…) per screen; landmarks (`main`, nav).
- **Status announcements:** session completion and plan (re)generation results announced via an `aria-live="polite"` region; the disclaimer/low-intensity banner associated with the plan region (`role`/`aria-live` as appropriate).
- **Non-text contrast:** `StatusBadge` (green/amber) and deload markers must meet **4.5:1** (text) / **3:1** (UI) contrast — verify token values, adjust classes if needed.
- **Reduced motion:** `Skeleton` `animate-pulse` and any transitions respect `prefers-reduced-motion`.
- **Names/labels:** icon-only/ambiguous controls get accessible names; links have discernible text.

**Output:** an audit findings table (issue → WCAG SC → screen → fix) and the corresponding remediations landed in the existing components. No component is added or redesigned.

---

# 2. Performance Review

**Targets (spec §34):** `WK-NFR-001` generation < 500 ms server-side; `WK-NFR-002` deterministic; `WK-NFR-003` cursor pagination ≤ 100; `WK-NFR-004` latest served from cached `latest_version` (no regeneration on read); `WK-NFR-005` catalog queries backed by GIN/btree indexes.

**Server/API measurements:**

- Instrument and confirm **generate < 500 ms** for representative profiles (pure engines + one RPC; no external calls). Record p50/p95 from the existing structured logs / a timing harness.
- Verify `/plan/latest` reads `latest_version` JSONB (no regeneration) and `/history`,`/exercises` use cursor pagination with `limit ≤ 100`.
- Confirm the `0003` indexes are used (`EXPLAIN` on the catalog/browse queries).

**Web measurements & budgets:**

- **Lighthouse** (performance/best-practices) on `/workouts`, `/workouts/plan`, `/workouts/history`; set budgets (e.g. First Load JS ≤ ~130 kB — current workout pages ~128–129 kB; LCP/CLS thresholds).
- **TanStack Query** cache review: confirm `staleTime`/invalidation avoid redundant refetches; the **Session Detail week-scan** (up to `weeks` sequential `sessions?week=` calls — flagged in Phase 3) is measured and, if material, mitigated by reading the already-cached sessions or passing the week via query param (no API change required).
- Bundle check via the Next build output; no code-splitting redesign — only remove obvious waste.

**Scope guard:** measurement + **targeted, low-risk** fixes only. No architectural performance work, no new caching layers, no infra changes.

---

# 3. Security Review

Re-audit against spec §30 and Packet 002 patterns (no new mechanisms):

- **RLS:** re-run the psql owner-only + version-immutability + session-materialization regression (Phase 1 harness) and the **Supabase security advisor**; confirm RLS enabled on all `public` tables (incl. reference tables read-only).
- **AuthZ:** every workout/exercise endpoint uses `withApi({ auth: true })`; ownership enforced server-side (cross-user → `NOT_FOUND`). Add/confirm an E2E cross-user isolation test (two users).
- **Sensitive data (§33):** verify logs contain **counts/booleans only** — no raw contraindications or health specifics; error envelopes leak no internals (`INTERNAL_ERROR` generic message).
- **Disclaimer/liability (§22.4):** confirm every plan surfaces `disclaimerId`; the **legal copy is `⚠` Requires Product Decision (legal)** — a production gate.
- **Secrets/env:** `SUPABASE_SERVICE_ROLE_KEY` server-only; `NEXT_PUBLIC_*` are the only client-exposed vars; document required env (see §6). Session cookies remain httpOnly via `@supabase/ssr`.
- **Headers:** add baseline security headers in `next.config.ts` (e.g. `X-Frame-Options`/frame-ancestors, `X-Content-Type-Options`, `Referrer-Policy`) — configuration only, no CSP redesign of the app.
- **Dependencies:** `pnpm audit` triage; note/patch high-severity where low-risk.

**`⚠` product sign-offs that gate production (unchanged, restated):** contraindication mappings (PD-EL-04/MS-01), intensity cap values (PD-INT-02), clearance policy (PD-MS-02), disclaimer legal copy (PD-MS-04), cardio/deload params (PD-WM-05/DL-01).

---

# 4. Playwright E2E Strategy

**Add** Playwright (`@playwright/test`, `playwright.config.ts`) as the web E2E harness (distinct from the Vitest unit/component suite; spec §35). Runs against the built app + local Supabase; DB reset + user seeding per run via the admin API / auth endpoints. Auth handled via saved `storageState` per fixture user. The deterministic engine makes generated-plan assertions stable.

**Critical journeys (mapped to acceptance criteria):**

1. **Auth:** register → login → logout; protected-route redirect when unauthenticated.
2. **Assessment → generate:** submit assessment → `/workouts` empty → **Generate** → plan appears (WK-WEB-001).
3. **View plan:** weekly view shows days, `sets×reps×rest×RIR`, warm-up/cooldown, cardio, **deload week** marker, disclaimer (WK-WEB-002/005).
4. **Session completion:** open a session → **Mark complete** → status persists; **Skip** path; **one-way** (no undo) confirmed (decision #4).
5. **Regeneration:** confirm dialog → new version; **history newest-first**; prior version read-only (WK-VER-001, decisions #5/#7).
6. **Empty/guided states:** no assessment → guidance to `/assessment`; no plan → Generate CTA.
7. **Safety:** a contraindication/clearance fixture → low-intensity plan + disclaimer; **no excluded exercise appears** (WK-SAFE-001/002).
8. **Isolation:** user B cannot see user A's plan/sessions (cross-user → not found).
9. **Accessibility gate:** `@axe-core/playwright` scan on each workout screen (0 serious/critical violations).

**CI:** headless Playwright job (Supabase service container or `supabase start`), artifacts (trace/video) on failure. Keep flake low via deterministic seeding and explicit awaits.

---

# 5. Manual QA Checklist

Executed on the running web app (mirrors spec §36 + Phase 3 screens):

- [ ] Generate for a complete profile → correct split/volume/intensity; disclaimer present.
- [ ] Regenerate → new version; history shows both; prior version unchanged/read-only.
- [ ] No submitted assessment → clear "complete assessment" guidance.
- [ ] Bodyweight-only equipment → only performable exercises shown.
- [ ] Contraindication profile → excluded movements absent; safe alternatives present.
- [ ] `requiresMedicalClearance` → low-intensity plan + disclaimer/clearance notice.
- [ ] Mark a session complete → status updates in the week list and detail; **Skip** works; terminal sessions are non-editable.
- [ ] Deload week clearly indicated; week tabs switch correctly.
- [ ] History newest-first; version detail read-only.
- [ ] Loading (skeletons), empty (guided), and error (retry) states on every screen.
- [ ] **Internal engine metrics never shown** (no quality/recovery score, no generator/engine version — decision #8).
- [ ] Cross-user access blocked.
- [ ] Keyboard-only walkthrough of all workout screens; visible focus; dialog focus trap + Escape.
- [ ] Screen-reader pass (labels, status announcements, headings/landmarks).
- [ ] Responsive layout at mobile/tablet/desktop widths (web responsive; not native).
- [ ] `pnpm lint` / `typecheck` / `build` / `test` all pass.

---

# 6. Documentation Updates

(To be applied during implementation — this planning doc only lists them.)

- `README.md` — run instructions, required env (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_BASE_URL`), local Supabase workflow, the full **web route map** (auth + protected + workouts).
- **`apps/web/.env.example`** (or documented vars) — resolves the Phase 3 dev-env gap so contributors can run the app without a mystery shell env.
- `AI_CONTEXT.md` — advance status (Workout Engine web-complete; hardening phase).
- `implementation/000_Engineering_Playbook.md` §10 — add **test** and **E2E** to the verification checklist / Definition of Done.
- `docs/project-history/` — a decision-log entry recording Phase 4 (testing & production validation) and the outstanding `⚠` product sign-offs.
- `supabase/README.md` — already current (0003/0004 + RPC + RLS); re-verify only.
- **Not modified:** ADRs, architecture docs, PRD, design, the Packet 004 spec, Product Decisions.

---

# 7. Production Readiness

Web MVP go-live checklist (no infra build in this doc — readiness assessment + gating):

- **Environments/secrets:** Vercel (web) + hosted Supabase; `SUPABASE_SERVICE_ROLE_KEY` server-only; `NEXT_PUBLIC_*` set per environment.
- **Migrations:** forward-only `0001–0004` apply on the hosted project; generated types regenerated in CI; RLS verified on prod.
- **Observability:** choose an error/monitoring sink (e.g. Sentry) honoring §33 (no sensitive health data); structured logs with correlation ids (already present).
- **CI gates:** lint + typecheck + build + Vitest + Playwright (+ axe) must pass to deploy; migration check.
- **Rate limiting / abuse:** existing auth rate limits confirmed; generation is authenticated + manual (PD-PZ-03).
- **Backups/rollback:** Supabase PITR/backups enabled; documented rollback.
- **Health check:** `/api/v1/health` monitored.
- **`⚠` PRODUCTION GATES (must be signed off before public launch):** medical contraindication mappings, intensity cap values, clearance policy, **disclaimer legal copy**, cardio/deload parameters. These gate _release_, not this phase's structural work.

---

# 8. Verification Strategy

"Green" for Phase 4 = all of:

- `pnpm lint` (8/8, incl. `jsx-a11y` + engine determinism guard) · `pnpm typecheck` (8/8) · `pnpm build` (1/1) · `pnpm test` (Vitest, all pass).
- **Playwright E2E** suite green (headless, CI) incl. the axe accessibility gate (0 serious/critical).
- **psql RLS/versioning/session** regression green (Phase 1 harness) + Supabase security advisor clean.
- **Lighthouse** budgets met on the three workout pages; generate `< 500 ms` (p95) confirmed.
- `pnpm audit` triaged (no unaddressed high/critical).
- **Manual QA checklist** (§5) signed off.
- CI updated so every gate runs on PR.

---

# 9. Exit Criteria

Phase 4 is complete when:

1. Accessibility: workout screens + core flows meet WCAG 2.1 AA; axe scans clean; keyboard + SR verified (`WK-A11Y-001`).
2. Performance: §34 targets met (generate < 500 ms, cached latest, paginated, indexed); web budgets met; the session-detail scan mitigated or shown immaterial.
3. Security: RLS/ownership/log-hygiene/headers verified; `pnpm audit` triaged; cross-user isolation E2E green.
4. Playwright E2E: all critical journeys + isolation + axe gate pass in CI.
5. Manual QA checklist signed off; decision #8 (no engine metrics) confirmed in UI.
6. Documentation updates landed (README, `.env.example`, AI_CONTEXT, Playbook, project-history).
7. Production-readiness checklist satisfied **except** the `⚠` product/legal/medical sign-offs, which are explicitly listed as release gates with owners.
8. Full verification (§8) green in CI. No new features, no architecture/engine/Product-Decision changes.

---

# 10. Deliverables

**Source / config (created):**

- `apps/web/playwright.config.ts` + `apps/web/e2e/**` specs (auth, assessment→generate, view, complete/skip, regenerate/history, empty states, safety, isolation, axe).
- CI workflow update (`.github/workflows/ci.yml`) — add test + Playwright (+ Supabase) jobs.
- `apps/web/.env.example` (or documented env).

**Source (modified — a11y/perf/security fixes only, no features):**

- Workout components for a11y: `regenerate-dialog.tsx` (focus trap/Escape/labelledby), `plan-week-view.tsx` (tablist semantics + keyboard), `status-badge.tsx`/tokens (contrast), live-region for completion/generation, `workout-states.tsx`/`Skeleton` (reduced-motion).
- `apps/web/next.config.ts` — baseline security headers.
- Possibly `session-detail-view.tsx` — cache-aware session resolution (perf), no API change.
- `apps/web/eslint.config.mjs` — enable `jsx-a11y` recommended.
- `apps/web/package.json` — `@playwright/test`, `@axe-core/playwright`, `eslint-plugin-jsx-a11y` devDeps.

**Documentation (modified):** `README.md`, `AI_CONTEXT.md`, `implementation/000_Engineering_Playbook.md`, `docs/project-history/` entry.

**Report:** `implementation/reports/Packet_004_Phase_4_Report.md` (enterprise format: summary, scope, a11y/perf/security results, E2E + manual QA outcomes, verification, production-readiness assessment with `⚠` gates, deviations, risks, recommendation).

---

**Constraints honoured:** no new features, no architecture change, no Workout Engine redesign, no Product Decision change; web-only (mobile deferred); consumes the existing Phase 2 APIs and Phase 3 UI. **Planning only — no code written, no files modified beyond creating this document. Phase 4 implementation remains NOT approved; awaiting architecture review.**
