# 001_Project_Bootstrap.md

> **Implementation Packet:** 001
>
> **Title:** Project Bootstrap
>
> **Status:** Approved for Implementation
>
> **Execution Mode:** Claude Code – Implement Mode

---

# Objective

Create a production-ready engineering foundation for Fitness Tracker AI.

This packet establishes the repository, tooling, workspace, CI, and application shells. No business features are implemented.

---

# Repository Reading Order

Claude Code must read these files before making changes:

1. AI_CONTEXT.md
2. README.md
3. docs/foundation/00_Project_Constitution.md
4. docs/prd/00_Master_PRD.md
5. docs/architecture/*.md
6. docs/design/03_Design_System.md
7. docs/engineering/09_Claude_Code_Guide.md
8. adr/*.md

---

# Scope

Create:

- Turborepo
- pnpm workspace
- apps/web (Next.js)
- apps/mobile (Expo)
- packages/
  - ai
  - config
  - theme
  - types
  - utils
  - validation
- supabase/
- GitHub Actions
- ESLint
- Prettier
- Husky
- lint-staged
- commitlint
- EditorConfig
- Base environment configuration
- Health API endpoint: GET /api/v1/health

---

# Explicit Non-Goals

Do NOT implement:

- Authentication
- Dashboard
- Fitness Assessment
- Workout Engine
- Nutrition
- Progress Tracking
- AI Features
- Database schema beyond project bootstrap
- Production UI screens

---

# Technology Stack

- Turborepo
- pnpm
- Next.js (App Router)
- Expo
- TypeScript (strict)
- Tailwind CSS
- shadcn/ui (Web only)
- Supabase
- Zod

---

# Required Directory Structure

Create:

apps/
packages/
supabase/
.github/workflows/

Do not modify documentation except where setup instructions must be updated.

---

# Acceptance Criteria

- `pnpm install` succeeds.
- `pnpm lint` succeeds.
- `pnpm typecheck` succeeds.
- `pnpm build` succeeds.
- Web app starts.
- Expo app starts.
- Health endpoint returns HTTP 200.

---

# Verification Commands

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter web dev
pnpm --filter mobile start
```

---

# Definition of Done

- Repository builds successfully.
- CI workflow exists.
- Shared packages resolve correctly.
- No TypeScript errors.
- No ESLint errors.
- No placeholder application features.

---

# Required Implementation Report

At completion Claude Code must provide:

- Summary
- Files created
- Files modified
- Architectural decisions followed
- Known limitations
- Manual verification checklist
- Suggested next implementation packet

---

# Next Packet

002_Authentication.md

_End of Implementation Packet 001_
