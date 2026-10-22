# ADR-001-Monorepo-Strategy.md

> **ADR ID:** ADR-001
>
> **Title:** Monorepo Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI will be delivered as a single product containing:

- Web application
- Mobile application
- Shared business logic
- Shared validation
- Shared AI layer
- Shared configuration

Maintaining separate repositories would introduce duplication, version drift, and more complex releases.

---

# Decision

The project will use a **monorepo** managed with:

- Turborepo
- pnpm Workspaces

Repository layout:

```text
apps/
  web/
  mobile/

packages/
  ai/
  config/
  theme/
  types/
  utils/
  validation/

supabase/
docs/
```

---

# Rationale

Benefits include:

- Single source of truth
- Shared TypeScript types
- Shared validation schemas
- Shared tooling
- Simplified CI/CD
- Atomic commits
- Easier onboarding

---

# Alternatives Considered

## Multiple Repositories

**Pros**

- Independent releases

**Cons**

- Duplicate configuration
- Dependency synchronization
- Harder cross-platform changes

**Decision:** Rejected

### Nx

**Pros**

- Powerful tooling

**Cons**

- More complexity than needed

**Decision:** Rejected

### Plain pnpm Workspace

**Pros**

- Simplicity

**Cons**

- Lacks Turborepo task orchestration and caching

**Decision:** Rejected

---

# Consequences

## Positive

- Better developer experience
- Faster incremental builds
- Centralized tooling
- Easier feature development

## Trade-offs

- Larger repository
- Requires clear package boundaries

These trade-offs are acceptable.

---

# Implementation Rules

- Applications belong only in `apps/`.
- Shared libraries belong only in `packages/`.
- Applications must never import directly from another application.
- Cross-platform UI components are **not** shared.
- Only business logic, configuration, validation, types, utilities, AI helpers, and design tokens are shared.

---

# Validation Criteria

This ADR is satisfied when:

- Turborepo is configured.
- pnpm workspaces are configured.
- Shared packages build independently.
- Web and mobile applications build successfully.

---

# Related Documents

- README.md
- AI_CONTEXT.md
- docs/foundation/00_Project_Constitution.md
- docs/architecture/02_System_Architecture.md
- docs/engineering/09_Claude_Code_Guide.md

---

# Future Review

Review this ADR if:

- Additional platforms are introduced.
- Build performance becomes a concern.
- Repository scale requires a different strategy.

---

_End of ADR-001_
