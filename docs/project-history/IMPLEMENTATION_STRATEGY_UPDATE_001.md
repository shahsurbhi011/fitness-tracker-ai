# Architecture Decision Update — Web-First Implementation Strategy

> **Type:** Implementation sequencing decision (approved)
> **Effective:** 2026-07-01
> **Scope:** Sequencing only — product vision, architecture, technology stack, and the shared backend are unchanged.

---

## Summary

The product vision remains unchanged:

- Web Application
- Mobile Application

The architecture, technology stack, and shared backend are unchanged. **Only the implementation sequence is changing.** Effective immediately, the project follows a **Web-First** development approach.

## Implementation Order

1. Shared Packages
2. Backend APIs
3. Web Application
4. Web Testing & Production Validation
5. Mobile Application

## Rules

1. Mobile implementation is deferred until the Web MVP is complete.
2. Do not implement additional mobile features.
3. Do not delete existing mobile code.
4. Keep the Expo application bootstrapped and compilable where practical.
5. Continue maintaining: shared types, shared validation, shared utils, shared config, shared API contracts.
6. Continue implementing all future packets for the Web platform only unless explicitly instructed otherwise.
7. Do not change architecture documents or ADRs unless requested.
8. This is an implementation sequencing decision only.

## Current Status

| Packet      | Status            |
| ----------- | ----------------- |
| Packet 001  | ✅ Complete       |
| Packet 002  | Continue Web Only |
| Packet 003  | Continue Web Only |
| Packet 004+ | Web Only          |

Mobile work resumes after the Web MVP reaches production readiness.

## Notes

- Existing mobile code (including the Packet 003 Phase 4 mobile assessment wizard) is retained and kept compilable; this decision defers _further_ mobile work, it is not a rollback.
- Shared packages continue to be built for both platforms, since they are the contract the deferred mobile app will consume.

---

_Referenced by `AI_CONTEXT.md` and `implementation/000_Engineering_Playbook.md`._
