# 🏋️ Fitness Tracker AI

> **An AI-powered fitness, nutrition, and health platform built with a product-first and engineering-first approach.**

![Status](https://img.shields.io/badge/status-Documentation%20Phase-blue)
![Version](https://img.shields.io/badge/version-0.1.0-success)

---

## Vision

Fitness Tracker AI is designed to become a complete digital health ecosystem—not just a workout tracker.

The platform will combine:

- 🤖 AI Fitness Assessment
- 💪 Personalized Workout Plans
- 🥗 AI Nutrition Planner
- 📷 Meal Recognition
- 📈 Progress Analytics
- 🧠 AI Coach
- 💧 Habit & Water Tracking
- 😴 Recovery Insights
- 📱 Web + Android + iOS

---

## Current Status

**Web MVP in progress (Web-First strategy).** Implemented packets:

- ✅ Packet 001 — Monorepo bootstrap
- ✅ Packet 002 — Identity & Access Management (auth)
- ✅ Packet 003 — Fitness Assessment
- ✅ Packet 004 — Workout Engine (data → deterministic engine/API → web UI → hardening)

Mobile (Expo) is bootstrapped and kept compilable but deferred until the Web MVP is production-ready.

---

## Local Development

Prerequisites: Node ≥ 20, pnpm, Docker (for local Supabase).

```bash
pnpm install
npx supabase start                 # local Postgres/Auth (Docker)
npx supabase db reset              # apply migrations 0001–0004 (+ reference seed)
bash scripts/gen-types.sh          # regenerate packages/types/src/database.ts

# Web app env — copy the example and fill from `npx supabase status`
cp apps/web/.env.example apps/web/.env.local
# set NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY

pnpm --filter web dev              # http://localhost:3000
```

Verification:

```bash
pnpm lint        # ESLint (incl. jsx-a11y + engine determinism guard)
pnpm typecheck   # tsc --noEmit (all workspaces)
pnpm test        # Vitest (unit + component)
pnpm build       # Next production build
pnpm --filter web test:e2e   # Playwright (Chromium + WebKit; requires the stack up)
```

### Web Routes

| Route                                              | Auth     | Purpose                                         |
| -------------------------------------------------- | -------- | ----------------------------------------------- |
| `/`, `/login`, `/register`, `/reset-password`      | public   | Auth                                            |
| `/dashboard`                                       | required | Account overview                                |
| `/assessment`, `/assessment/history`               | required | Fitness assessment wizard + history             |
| `/workouts`                                        | required | Workout dashboard (plan summary + current week) |
| `/workouts/plan`                                   | required | Full 4-week program                             |
| `/workouts/sessions/[id]`                          | required | Session detail + completion                     |
| `/workouts/history`, `/workouts/history/[version]` | required | Plan version history (read-only)                |
| `/profile`                                         | required | Profile settings                                |

---

## Repository Structure

```text
fitness-tracker-ai/
│
├── docs/
├── prompts/
├── adr/
├── templates/
├── checklists/
├── assets/
├── decisions/
│
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── AI_CONTEXT.md
├── LICENSE
└── .gitignore
```

---

## Planned Technology Stack

| Layer      | Technology                                                    |
| ---------- | ------------------------------------------------------------- |
| Web        | Next.js + TypeScript                                          |
| Mobile     | Expo + React Native                                           |
| Backend    | Supabase                                                      |
| Database   | PostgreSQL                                                    |
| Styling    | Tailwind CSS + shadcn/ui                                      |
| AI         | Provider Abstraction Layer (OpenAI, Claude, future providers) |
| Charts     | Recharts / Victory                                            |
| Deployment | Vercel + Supabase                                             |

---

## Documentation Roadmap

| Document                   | Status      |
| -------------------------- | ----------- |
| 00_Project_Constitution.md | ✅ Complete |
| 01_Product_Vision.md       | ⏳ Next     |
| 02_System_Architecture.md  | Planned     |
| 03_Design_System.md        | Planned     |
| 04_Database.md             | Planned     |
| 05_Backend.md              | Planned     |
| 06_Frontend.md             | Planned     |
| 07_AI.md                   | Planned     |
| 08_Security.md             | Planned     |
| 09_Testing.md              | Planned     |
| 10_Deployment.md           | Planned     |

---

## Development Workflow

1. Engineering Specification
2. Architecture Review
3. Claude Code Implementation Prompt
4. Implementation
5. Review
6. Refinement
7. Merge

---

## Guiding Principles

- User-first
- AI-first
- Privacy-first
- Mobile-first
- Accessibility-first
- Production-ready
- Documentation-driven

---

## License

License will be finalized before the first public release.
