# Decision Log — Packet 004 Phase 4 (Web Hardening & Production Validation)

> **Type:** Testing & production-validation record
> **Date:** 2026-07-01
> **Scope:** Web only (Web-First). No new features; no architecture/engine/Product-Decision changes.

## What landed

- **Accessibility (WCAG 2.1 AA):** dialog focus-trap/Escape/labelled+described + focus return; week selector as a proper `tablist`/`tab`/`tabpanel` with arrow-key navigation; `aria-live` announcements for generation/completion; reduced-motion on skeletons; **Design System token fix** — `--muted-foreground` darkened (46.1% → 40%) to meet 4.5:1 on muted/card backgrounds. `eslint-plugin-jsx-a11y` recommended enabled. Axe (WCAG 2 A/AA) scans pass with **0 serious/critical** on the workout screens.
- **Security:** baseline headers in `next.config.ts` (X-Content-Type-Options, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, DNS-prefetch off); RLS/versioning re-verified; `pnpm audit` triaged (findings are in the **deferred Expo/mobile toolchain**, not the web production surface).
- **Correctness/perf:** workout **sessions are now scoped to the active plan version** (previously `/sessions?week=` mixed versions after a regeneration) — surfaced by E2E and fixed in the repository/service; session links carry `?week=` so Session Detail fetches one week instead of scanning all.
- **E2E:** Playwright suite (`apps/web/e2e`) — seed→auth setup project + workout journeys + axe scans, green on **Chromium and WebKit** (Chrome/Edge = Chromium; Safari = WebKit).
- **Docs:** README (run steps, env, route map), `apps/web/.env.example`, Playbook verification checklist (+ test + e2e), AI_CONTEXT status.

## Production gates (still open — require product/legal/medical sign-off)

Contraindication mappings (PD-EL-04/MS-01), intensity cap values (PD-INT-02), clearance policy (PD-MS-02), **disclaimer legal copy** (PD-MS-04), cardio/deload parameters (PD-WM-05/DL-01). These gate public launch, not the structural build.

## Not done (out of scope / deferred)

Mobile UI, AI, analytics, notifications, offline, performance _optimization_ beyond measurement-driven fixes, production deployment, and the observability sink selection (recommended: Sentry honoring §33).
