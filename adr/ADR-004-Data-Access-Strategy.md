# ADR-004-Data-Access-Strategy.md

> **ADR ID:** ADR-004
>
> **Title:** Data Access Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI requires a secure, maintainable, and scalable approach to accessing application data.

The architecture must enforce Row Level Security (RLS), avoid duplicated business logic, and provide a consistent data access pattern for both web and mobile clients.

---

# Decision

The project adopts a **Supabase-first** data access strategy.

Initial implementation will use:

- Supabase Client SDK
- PostgreSQL
- SQL Migrations
- Generated TypeScript database types
- Row Level Security (RLS)

An ORM such as Drizzle ORM will **not** be introduced during the foundation phase.

---

# Data Flow

```text
Client
   │
   ▼
Next.js Route Handler
   │
   ▼
Service Layer
   │
   ▼
Supabase Client
   │
   ▼
PostgreSQL
```

All database access passes through the Service Layer.

---

# Rationale

Benefits include:

- Native Supabase support
- Full compatibility with RLS
- Fewer moving parts
- Easier debugging
- Reduced maintenance
- Simpler onboarding

---

# Data Access Rules

- Never access the database directly from UI components.
- Business logic belongs only in the Service Layer.
- Validate all input before database operations.
- Enforce RLS on every user-owned table.
- Prefer generated database types over handwritten interfaces.

---

# Alternatives Considered

## Drizzle ORM

**Pros**

- Excellent developer experience
- Strong typing

**Cons**

- Additional abstraction
- Potential RLS misuse
- Extra maintenance

**Decision:** Deferred until a future review.

---

## Prisma

**Pros**

- Mature ORM
- Rich tooling

**Cons**

- Poor fit for Supabase-first architecture
- Extra deployment complexity

**Decision:** Rejected.

---

# Consequences

## Positive

- Strong security model
- Consistent access pattern
- Lower operational complexity
- Easier schema evolution

## Trade-offs

- SQL migrations require discipline.
- Some convenience features of ORMs are postponed.

---

# Implementation Rules

- Every schema change uses a migration.
- Never edit previously applied migrations.
- RLS is enabled from the first migration.
- Database types are regenerated after schema changes.
- API layer never bypasses the Service Layer.

---

# Validation Criteria

This ADR is satisfied when:

- RLS protects all user-owned tables.
- Generated types match the schema.
- Migrations are version controlled.
- No application code accesses PostgreSQL directly.

---

# Related Documents

- docs/architecture/04_Database_Architecture.md
- docs/architecture/05_Authentication_Architecture.md
- docs/architecture/06_API_Architecture.md
- AI_CONTEXT.md

---

# Future Review

Revisit this ADR if:

- Data access complexity grows substantially.
- Multiple databases are introduced.
- ORM benefits outweigh the added complexity.

---

_End of ADR-004_
