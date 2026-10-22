# ADR-005-AI-Provider-Strategy.md

> **ADR ID:** ADR-005
>
> **Title:** AI Provider Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI depends on AI for assessment interpretation, workout generation, nutrition planning, progress insights, and coaching.

The architecture should avoid vendor lock-in while keeping the initial implementation simple and maintainable.

---

# Decision

The system will implement a provider abstraction layer from day one.

Initial production provider:

- OpenAI

Future supported providers:

- Anthropic
- Google Gemini
- Azure OpenAI
- Other compatible providers

Only one provider (OpenAI) will be implemented during the foundation phase.

---

# Architecture

```text
Application
      │
      ▼
AI Service
      │
      ▼
Provider Interface
      │
      ├── OpenAI Adapter
      ├── Anthropic Adapter (future)
      ├── Gemini Adapter (future)
      └── Other Providers (future)
```

The application must never communicate directly with provider SDKs.

---

# Rationale

Benefits:

- No vendor lock-in
- Easier testing
- Simpler future migration
- Cleaner separation of concerns
- Consistent API surface

---

# Prompt Strategy

Prompts must:

- Live outside UI components
- Be version controlled
- Accept structured input
- Produce structured output
- Be reusable

---

# Response Strategy

AI responses must:

- Validate against JSON schemas
- Reject malformed output
- Support retries
- Log failures
- Support graceful fallback

---

# Alternatives Considered

## Direct OpenAI SDK Everywhere

**Pros**

- Fast initial development

**Cons**

- Tight coupling
- Difficult migration
- Duplicated logic

**Decision:** Rejected

---

## Multiple Providers From Day One

**Pros**

- Maximum flexibility

**Cons**

- Higher complexity
- Slower delivery
- More testing effort

**Decision:** Deferred

---

# Consequences

## Positive

- Stable architecture
- Easier provider replacement
- Better maintainability

## Trade-offs

- Slight upfront abstraction cost
- Future adapters require implementation

---

# Implementation Rules

- Never call provider SDKs from UI.
- Never hard-code prompts in components.
- AI outputs must be validated before use.
- Business logic decides when AI is invoked.

---

# Validation Criteria

This ADR is satisfied when:

- OpenAI is the only configured provider.
- Provider abstraction exists.
- Prompt registry exists.
- Structured output validation is implemented.

---

# Related Documents

- docs/architecture/07_AI_Architecture.md
- AI_CONTEXT.md
- docs/engineering/09_Claude_Code_Guide.md

---

# Future Review

Review this ADR when:

- A second provider is introduced.
- Cost optimization requires provider routing.
- Model capabilities significantly change.

---

_End of ADR-005_
