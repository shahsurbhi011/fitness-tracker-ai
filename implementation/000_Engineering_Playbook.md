# 000_Engineering_Playbook.md

> **Document:** Engineering Playbook
>
> **Version:** 1.0.0
>
> **Audience:** Claude Code, Contributors, Maintainers
>
> **Purpose:** Defines the permanent engineering rules for implementing Fitness Tracker AI.

---

# 1. Mission

This playbook is the operational handbook for all implementation work.

Every implementation packet must follow this playbook.

---

# 2. Required Reading Order

Before writing code, always read:

1. AI_CONTEXT.md
2. README.md
3. Relevant ADRs
4. Relevant Specifications
5. Current Implementation Packet

---

# 3. Engineering Principles

- Build only the requested scope.
- Do not invent requirements.
- Keep business logic out of UI.
- Prefer composition over duplication.
- Follow ADRs unless explicitly superseded.

---

# 4. Repository Rules

Applications:

- apps/web
- apps/mobile

Shared packages:

- packages/ai
- packages/config
- packages/theme
- packages/types
- packages/utils
- packages/validation

Applications must never import from each other.

---

# 5. Coding Standards

- TypeScript strict mode
- ESLint clean
- Prettier formatted
- Small focused modules
- Strong typing
- Meaningful naming

---

# 6. Architecture Rules

- Route Handlers contain no business logic.
- Service Layer owns business rules.
- Database access goes through the Service Layer.
- RLS enabled from first migration.

---

# 7. UI Rules

Web:

- Next.js
- Tailwind CSS
- shadcn/ui

Mobile:

- Expo
- Native React Native components

Share only design tokens, utilities, types, validation and configuration.

---

# 8. AI Rules

- Provider abstraction
- OpenAI initially
- Structured JSON responses
- Prompt versioning
- Background processing for long-running AI tasks

---

# 9. Git Rules

Each implementation packet should result in:

- One focused feature branch
- One pull request
- One review cycle

Avoid mixing unrelated changes.

---

# 10. Verification Checklist

Every packet must pass:

- pnpm install
- pnpm lint
- pnpm typecheck
- pnpm test (Vitest — unit + component)
- pnpm build
- pnpm --filter web test:e2e (Playwright — for web UI packets; Chromium + WebKit, with the local stack running)

Run any packet-specific verification steps before completion.

---

# 11. Definition of Done

A packet is complete only if:

- Acceptance criteria satisfied
- Build succeeds
- Lint succeeds
- Typecheck succeeds
- Documentation updated (if required)
- No unrelated files modified

---

# 12. Mandatory Claude Report

After every implementation, Claude must provide:

- Summary
- Files created
- Files modified
- Architectural decisions followed
- Known limitations
- Manual verification steps
- Suggested next packet

---

# 13. Repository Health

Track:

- Build status
- Type safety
- Lint status
- ADR compliance
- Specification compliance

---

# 14. Change Control

Architecture changes require:

- Updated ADR
- Updated specification (if applicable)
- Explicit approval before implementation

---

# 15. Implementation Sequencing

Effective 2026-07-01, the project follows a **Web-First** sequence (product vision, architecture, technology stack, and shared backend unchanged):

1. Shared packages → 2. Backend APIs → 3. Web application → 4. Web testing & production validation → 5. Mobile application.

Implement future packets (004+) for the **Web platform only** unless explicitly instructed. Mobile is deferred until the Web MVP is production-ready: do not add mobile features, do not delete existing mobile code, and keep the Expo app compilable. Shared packages (types, validation, utils, config, API contracts) continue to serve both platforms.

Authoritative decision: `docs/project-history/IMPLEMENTATION_STRATEGY_UPDATE_001.md`.

---

_End of Engineering Playbook v1.0.0_
