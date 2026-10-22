# ADR-008-Notification-Strategy.md

> **ADR ID:** ADR-008
>
> **Title:** Notification Strategy
>
> **Status:** Accepted
>
> **Date:** 2026-06-29
>
> **Decision Makers:** Product Owner, CTO (Architecture)

---

# Context

Fitness Tracker AI needs timely user notifications for AI job completion, reminders, progress updates, and future coaching features across Web and Mobile.

The notification architecture must be scalable while avoiding unnecessary complexity during the foundation phase.

---

# Decision

Notifications will be delivered through multiple channels depending on the use case.

## Phase 1

- In-app notifications
- Supabase Realtime events

## Phase 2

- Expo Push Notifications
- Apple Push Notification service (APNs)
- Firebase Cloud Messaging (FCM)

Email and SMS remain future enhancements.

---

# Notification Architecture

```text
Application Event
        │
        ▼
Notification Service
        │
        ├── In-App
        ├── Supabase Realtime
        ├── Push (Future)
        └── Email (Future)
```

---

# Notification Categories

- AI Job Completed
- Workout Reminder
- Meal Reminder
- Water Reminder
- Weekly Progress Summary
- Goal Achieved
- System Announcement

---

# User Preferences

Users will be able to configure:

- Enabled notification types
- Push notifications
- In-app notifications
- Weekly summaries

Future:

- Quiet hours
- Notification frequency
- Time zone aware scheduling

---

# Rationale

Benefits:

- Responsive user experience
- Extensible architecture
- Supports future channels
- Clear separation between business events and delivery mechanisms

---

# Alternatives Considered

## Push Notifications Only

**Pros**

- Simple user model

**Cons**

- No web experience
- No realtime UI updates

**Decision:** Rejected

---

## Email First

**Pros**

- Easy implementation

**Cons**

- Slow feedback
- Poor engagement

**Decision:** Rejected

---

# Implementation Rules

- Business logic emits events.
- Notification Service decides delivery channels.
- Failed deliveries must be logged.
- Notification providers remain replaceable.

---

# Validation Criteria

This ADR is satisfied when:

- AI completion updates appear in-app.
- Supabase Realtime updates connected clients.
- Notification preferences are respected.
- Push infrastructure can be added without redesign.

---

# Related Documents

- ADR-006-Background-AI-Processing.md
- docs/architecture/07_AI_Architecture.md
- AI_CONTEXT.md

---

# Future Review

Review this ADR when:

- Push notifications are introduced.
- Email or SMS channels are added.
- Multi-device synchronization requirements expand.

---

_End of ADR-008_
