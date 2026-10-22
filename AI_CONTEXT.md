# AI_CONTEXT.md

> **Project:** Fitness Tracker AI
>
> **Purpose:** Persistent project context for AI coding assistants
>
> **Version:** 1.0.0
>
> **Read this file before implementing any feature.**

---

# Project Identity

Fitness Tracker AI is an AI-powered health and fitness platform focused on personalized fitness assessments, workout planning, nutrition guidance, habit tracking, progress analytics, and AI coaching.

The objective is to build a production-ready platform for Web, Android, and iOS.

---

# Current Project Status

Current Milestone:

**Web MVP (Web-First).** Implemented packets: 001 Bootstrap, 002 IAM, 003 Fitness Assessment, 004 Workout Engine (data → deterministic engine/API → web UI → Phase 4 hardening: a11y, security headers, Playwright E2E). Mobile deferred. Next candidate: Packet 005 (Nutrition) — not started.

**Engineering Foundation**

Completed Specifications:

- README
- Project Constitution
- Product Vision
- System Architecture
- Design System
- Master PRD (In Progress)
- Database Architecture
- Authentication Architecture
- API Architecture
- AI Architecture

Do not implement features outside the current milestone unless explicitly instructed.

---

# Implementation Strategy (Web-First)

Effective 2026-07-01, the project follows a **Web-First** implementation sequence. Product vision (Web + Mobile), architecture, technology stack, and the shared backend are unchanged — only the build order changed.

Implementation order:

1. Shared packages
2. Backend APIs
3. Web application
4. Web testing & production validation
5. Mobile application

Rules for AI coding assistants:

- Implement all future packets (004+) for the **Web platform only** unless explicitly instructed otherwise.
- Mobile implementation is deferred until the Web MVP is production-ready; do not add new mobile features.
- Do not delete existing mobile code; keep the Expo app bootstrapped and compilable where practical.
- Continue maintaining shared types, validation, utils, config, and API contracts (consumed by both platforms).

Authoritative decision record: `docs/project-history/IMPLEMENTATION_STRATEGY_UPDATE_001.md`.

---

# Technology Stack

## Monorepo

- Turborepo
- pnpm

## Web

- Next.js
- React
- TypeScript

## Mobile

- Expo
- React Native

## Backend

- Supabase
- PostgreSQL

## Styling

- Tailwind CSS
- shadcn/ui

## Validation

- Zod

---

# Architecture Rules

- Business logic must not live inside UI components.
- Share validation between client and server.
- Reuse components before creating new ones.
- Keep files small and focused.
- Use strong TypeScript typing.
- Do not introduce unnecessary dependencies.

---

# AI Rules

- Never invent requirements.
- Never change architecture.
- Never rename established folders.
- Never bypass validation.
- Prefer reusable solutions.

If documentation is unclear, stop and ask instead of guessing.

---

# Documentation Priority

When conflicts occur, follow this order:

1. Project Constitution
2. Master PRD
3. Architecture Specifications
4. Design System
5. Claude Code Guide
6. Feature Specifications

---

# Coding Standards

Always:

- TypeScript strict mode
- ESLint clean
- Prettier formatted
- Accessible UI
- Responsive layouts
- Error handling
- Loading states
- Empty states

---

# Definition of Done

A task is complete only if:

- Build succeeds
- Lint passes
- Types pass
- Tests pass (where applicable)
- Documentation updated
- Acceptance criteria satisfied

---

# Current Goal

Build the engineering foundation before implementing application features.

The first implementation milestone is to scaffold the project structure, tooling, authentication foundation, and shared packages.

---

# Future Milestones

- Dashboard
- Fitness Assessment
- Workout Engine
- Nutrition Engine
- Progress Tracking
- AI Coach
- Admin Portal

---

# Instruction to AI Coding Assistants

Before writing code:

1. Read this file.
2. Read the referenced specifications.
3. Confirm understanding of the requested task.
4. Implement only the requested scope.
5. Do not modify unrelated files.

_End of AI Context v1.0.0_
