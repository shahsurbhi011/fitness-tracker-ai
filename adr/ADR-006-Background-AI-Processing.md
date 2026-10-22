# ADR-006-Background-AI-Processing.md

> **ADR ID:** ADR-006
>
> **Title:** Background AI Processing
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

AI operations such as fitness assessment interpretation, workout generation, nutrition planning, and weekly reviews can take several seconds. Blocking HTTP requests would degrade user experience and increase timeout risk.

---

# Decision

AI-intensive work will execute asynchronously.

The request lifecycle is:

```text
User Action
      │
      ▼
Persist Data
      │
      ▼
Create Job Record
      │
      ▼
Return Success Response
      │
      ▼
Supabase Edge Function Worker
      │
      ▼
AI Provider
      │
      ▼
Persist Results
      │
      ▼
Supabase Realtime Notification
      │
      ▼
Client Refreshes State
```

The application never waits for AI generation before acknowledging successful user actions.

---

# Job Queue

A dedicated `jobs` table will manage background tasks.

Each job includes:

- id
- job_type
- status
- priority
- payload
- attempts
- created_at
- started_at
- completed_at
- error_message

Status values:

- queued
- processing
- completed
- failed
- cancelled

---

# Responsibilities

## API Layer

- Validate request
- Persist user data
- Create job
- Return immediately

## Worker

- Read queued jobs
- Execute AI task
- Retry failures
- Store structured results
- Update job status

---

# Rationale

Benefits:

- Responsive UI
- Better scalability
- Retry support
- Lower timeout risk
- Separation of concerns

---

# Alternatives Considered

## Synchronous AI Requests

**Pros**

- Simpler implementation

**Cons**

- Slow user experience
- Timeout risk
- Higher failure rate

**Decision:** Rejected

## External Queue (BullMQ, RabbitMQ)

**Pros**

- Advanced queueing

**Cons**

- Additional infrastructure
- Operational complexity

**Decision:** Deferred

---

# Failure Strategy

- Retry transient failures
- Mark permanent failures
- Log all failures
- Allow safe reprocessing

---

# Implementation Rules

- Never execute long AI tasks inside Route Handlers.
- Workers must be idempotent.
- Persist results only after validation.
- Clients poll or subscribe via Realtime for completion.

---

# Validation Criteria

This ADR is satisfied when:

- User requests return quickly.
- Jobs are persisted.
- Worker processes queued jobs.
- Realtime notifications update clients.
- Failed jobs can be retried.

---

# Related Documents

- docs/architecture/06_API_Architecture.md
- docs/architecture/07_AI_Architecture.md
- ADR-002-Backend-Architecture.md
- ADR-005-AI-Provider-Strategy.md

---

# Future Review

Review this ADR if:

- Dedicated queue infrastructure is adopted.
- AI workload increases substantially.
- Multi-region processing becomes necessary.

---

_End of ADR-006_
