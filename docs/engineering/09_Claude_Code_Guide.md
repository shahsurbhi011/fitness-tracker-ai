# 09_Claude_Code_Guide.md

> **Project:** Fitness Tracker AI
>
> **Category:** Engineering Guide
>
> **Version:** 1.0.0
>
> **Audience:** Claude Code (AI Coding Agent)

---

# Purpose

This guide defines how Claude Code must approach implementation for Fitness Tracker AI.

Read **AI_CONTEXT.md** before starting any task.

---

# Required Reading Order

1. AI_CONTEXT.md
2. README.md
3. Project Constitution
4. Master PRD
5. Relevant Architecture Specification
6. Relevant Design Specification

Do not begin implementation until these are understood.

---

# Implementation Principles

- Build only the requested scope.
- Do not invent requirements.
- Prefer reusable components.
- Keep business logic out of UI.
- Use shared validation.
- Favor composition over duplication.

---

# Repository Rules

Create or modify files only within the requested scope.

Never rename:

- folders
- packages
- specifications

without explicit instruction.

---

# Code Quality

Every change must:

- Compile successfully
- Pass TypeScript strict mode
- Pass ESLint
- Be Prettier formatted
- Avoid dead code
- Use meaningful naming

---

# UI Standards

Every screen must include:

- Loading state
- Empty state
- Error state
- Accessible labels
- Responsive layout

---

# API Standards

- Follow API Architecture specification.
- Validate every request.
- Return standardized responses.
- Never expose internal errors.

---

# Database Standards

- Use migrations.
- Respect Row Level Security.
- Never bypass authorization.
- Avoid destructive schema changes.

---

# AI Standards

- Use the provider abstraction layer.
- Validate structured outputs.
- Never hard-code prompts inside UI components.

---

# Testing Expectations

Where applicable:

- Unit tests
- Integration tests
- End-to-end tests for critical flows

---

# Definition of Done

A task is complete only when:

- Acceptance criteria are met
- Build succeeds
- Lint passes
- Types pass
- Tests pass (where applicable)
- Documentation is updated

---

# Common Mistakes to Avoid

- Inventing features
- Mixing business logic with UI
- Duplicating validation
- Ignoring accessibility
- Modifying unrelated files

---

# Implementation Packet Format

Each implementation request should contain:

1. Objective
2. Scope
3. Prerequisites
4. Files to Create
5. Files to Modify
6. Constraints
7. Acceptance Criteria
8. Verification Steps

Claude Code should implement only what is defined in the packet.

---

_End of Claude Code Guide v1.0.0_
