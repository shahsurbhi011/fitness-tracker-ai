# ADR-003-UI-Strategy.md

> **ADR ID:** ADR-003
>
> **Title:** UI Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI targets both Web and Mobile.

An early idea was to share a single React component library across both platforms. During architecture review this was rejected because shadcn/ui targets the web DOM while React Native uses native components.

---

# Decision

Use **platform-native UI implementations** with shared design foundations.

```text
apps/
├── web/
│   └── shadcn/ui
│
└── mobile/
    └── React Native Components

packages/
├── theme/
├── types/
├── validation/
├── utils/
├── config/
└── ai/
```

No shared React UI component library will be created.

---

# Rationale

Benefits:

- Native user experience
- Simpler maintenance
- Better accessibility
- Better platform performance
- Freedom to optimize each platform independently

---

# What Is Shared

The following may be shared:

- Design tokens
- Color palette
- Typography scale
- Spacing scale
- Icons (where compatible)
- Types
- Validation
- Utilities
- Business logic
- AI helpers
- Configuration

---

# What Is NOT Shared

Do not share:

- React components
- Navigation components
- Forms
- Layout components
- Platform-specific interactions

---

# Alternatives Considered

## Shared React UI Library

**Pros**

- Less duplicated UI code

**Cons**

- Platform incompatibilities
- Higher maintenance
- Compromised UX

**Decision:** Rejected

## React Native Web

**Pros**

- Greater code sharing

**Cons**

- Reduced platform optimization
- Additional complexity

**Decision:** Rejected

---

# Consequences

## Positive

- Cleaner architecture
- Better user experience
- Independent UI evolution

## Trade-offs

- Some UI duplication
- Requires disciplined design token management

---

# Implementation Rules

- All shared styling values originate from `packages/theme`.
- Business logic must never live in UI components.
- Keep UI presentation separate from application logic.
- Follow the Design System specification for both platforms.

---

# Validation Criteria

This ADR is satisfied when:

- Web uses shadcn/ui.
- Mobile uses native React Native components.
- Shared packages contain no React UI components.
- Visual consistency is maintained through shared design tokens.

---

# Related Documents

- docs/design/03_Design_System.md
- docs/architecture/02_System_Architecture.md
- AI_CONTEXT.md

---

# Future Review

Review this ADR if:

- A new cross-platform UI technology is adopted.
- Design token strategy changes significantly.

---

_End of ADR-003_
