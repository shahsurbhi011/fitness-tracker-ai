# ADR-002-Backend-Architecture.md

> **ADR ID:** ADR-002
>
> **Title:** Backend Architecture
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI requires one backend that serves both the Next.js web application and the Expo mobile application while maintaining a single business logic layer.

Earlier designs mixed Supabase Edge Functions with a traditional REST API, creating architectural ambiguity.

---

# Decision

The backend architecture will be:

```text
Next.js Route Handlers
        │
        ▼
Service Layer
        │
        ▼
Supabase
        │
        ▼
PostgreSQL
```

The mobile application will consume the same deployed HTTPS API.

Supabase is responsible for:

- Authentication
- PostgreSQL
- Row Level Security
- Storage
- Realtime
- Edge Functions (background jobs only)

---

# Rationale

This architecture provides:

- One backend implementation
- Shared business logic
- Consistent API contracts
- Easier deployment
- Simpler maintenance
- Clear separation of concerns

---

# Responsibilities

## Route Handlers

- Request validation
- Authentication
- Authorization
- API responses
- Error handling

## Service Layer

- Business rules
- Domain logic
- AI orchestration
- Data coordination

## Supabase

- Authentication
- Database
- Storage
- Realtime
- Background processing

---

# Edge Functions

Edge Functions are **not** the primary API.

They are reserved for:

- AI job workers
- Scheduled tasks
- Background processing
- Notifications

---

# Alternatives Considered

## Direct Supabase from clients

**Pros**

- Less backend code

**Cons**

- Business logic duplicated
- Harder API evolution
- Reduced flexibility

**Decision:** Rejected

## Dedicated NestJS backend

**Pros**

- Rich backend framework

**Cons**

- Additional deployment
- Higher operational complexity

**Decision:** Rejected

---

# Consequences

## Positive

- Single API surface
- Consistent security model
- Easier testing
- Shared business logic

## Trade-offs

- Route Handlers must remain lightweight.
- Long-running work must be delegated to background jobs.

---

# Implementation Rules

- Never place business logic directly inside Route Handlers.
- All database access flows through the service layer.
- APIs follow the API Architecture Specification.
- Background AI work executes through Edge Functions and queued jobs.

---

# Validation Criteria

This ADR is satisfied when:

- `/api/v1/health` is operational.
- Web and mobile consume the same API.
- Route Handlers contain no business logic.
- Background jobs execute independently.

---

# Related Documents

- docs/architecture/02_System_Architecture.md
- docs/architecture/04_Database_Architecture.md
- docs/architecture/05_Authentication_Architecture.md
- docs/architecture/06_API_Architecture.md
- docs/architecture/07_AI_Architecture.md

---

# Future Review

Review this ADR if:

- Multiple backend services are introduced.
- Significant scalability requirements emerge.
- Deployment architecture changes.

---

_End of ADR-002_
