# ADR-007-Data-Fetching-Strategy.md

> **ADR ID:** ADR-007
>
> **Title:** Data Fetching Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI serves both a Next.js web application and an Expo mobile application. Both platforms require consistent handling of server state, caching, synchronization, retries, and background refetching.

Using different data-fetching approaches would increase maintenance costs and create inconsistent user experiences.

---

# Decision

The project will standardize on **TanStack Query** for all server-state management across Web and Mobile.

Platform support:

- Next.js → TanStack Query
- Expo → TanStack Query

TanStack Query will be responsible for:

- Data fetching
- Caching
- Background refetching
- Query invalidation
- Optimistic updates
- Retry handling

---

# Architecture

```text
UI
 │
 ▼
TanStack Query
 │
 ▼
API Client
 │
 ▼
Next.js API
 │
 ▼
Service Layer
 │
 ▼
Supabase
```

---

# Rationale

Benefits include:

- One mental model across platforms
- Automatic caching
- Excellent developer experience
- Retry support
- Background synchronization
- Optimistic UI updates

---

# Query Rules

- Every API call must use a query or mutation hook.
- Query keys must be centralized.
- Cache invalidation must be explicit.
- Never fetch data directly inside UI components.

---

# Alternatives Considered

## SWR

**Pros**

- Lightweight

**Cons**

- Less feature rich
- Different mobile story

**Decision:** Rejected

---

## Redux Toolkit Query

**Pros**

- Mature ecosystem

**Cons**

- Additional complexity
- Unnecessary global state coupling

**Decision:** Rejected

---

## Manual Fetching

**Pros**

- Minimal dependencies

**Cons**

- No caching
- Duplicate logic
- Poor scalability

**Decision:** Rejected

---

# Consequences

## Positive

- Consistent data layer
- Reduced boilerplate
- Better UX
- Shared patterns across platforms

## Trade-offs

- Team must understand TanStack Query concepts
- Requires disciplined query key management

---

# Implementation Rules

- Server state belongs in TanStack Query.
- Client-only UI state stays within React state or dedicated local state management if introduced later.
- Never duplicate API calls across components.

---

# Validation Criteria

This ADR is satisfied when:

- Both Web and Mobile use TanStack Query.
- Query keys are centralized.
- Cache invalidation follows project conventions.
- No direct fetch calls exist in UI components.

---

# Related Documents

- ADR-002-Backend-Architecture.md
- docs/architecture/06_API_Architecture.md
- AI_CONTEXT.md

---

# Future Review

Review this ADR if:

- Offline-first requirements significantly expand.
- A different server-state solution demonstrates clear advantages.

---

_End of ADR-007_
