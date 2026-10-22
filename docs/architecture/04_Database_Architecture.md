# 04_Database_Architecture.md

> **Project:** Fitness Tracker AI
>
> **Category:** Architecture
>
> **Version:** 1.0.0
>
> **Status:** Approved for Foundation Phase
>
> **Depends On:**
>
> - 00_Project_Constitution.md
> - 00_Master_PRD.md
> - 02_System_Architecture.md

---

# 1. Objective

Define the database architecture that will power Fitness Tracker AI.

This specification is the authoritative source for all database design decisions.

---

# 2. Database Philosophy

The database must be:

- Secure by default
- Scalable
- Extensible
- Highly normalized where appropriate
- Optimized for read-heavy dashboards
- Easy to evolve through migrations

---

# 3. Technology

| Layer      | Choice                     |
| ---------- | -------------------------- |
| Database   | PostgreSQL                 |
| Platform   | Supabase                   |
| ORM        | Drizzle ORM (recommended)  |
| IDs        | UUID v7 (fallback UUID v4) |
| Migrations | Version-controlled SQL     |

---

# 4. Naming Standards

- Tables: snake_case, plural
- Columns: snake_case
- Foreign Keys: <entity>_id
- Primary Key: id
- Timestamps:
  - created_at
  - updated_at
- Soft Delete:
  - deleted_at (nullable)

---

# 5. Domain Model

Core domains:

1. Identity
2. Assessment
3. Workout
4. Nutrition
5. Progress
6. Habits
7. AI
8. Administration

---

# 6. Initial Tables

## Identity

- users
- profiles
- user_preferences

## Assessment

- fitness_assessments
- assessment_answers

## Workout

- workout_plans
- workout_days
- workout_exercises
- workout_logs

## Nutrition

- nutrition_plans
- meals
- meal_logs
- water_logs

## Progress

- body_measurements
- progress_photos
- goals

## Reference Data

- exercises
- foods

---

# 7. Relationships

users
├── profiles
├── fitness_assessments
├── workout_plans
├── nutrition_plans
├── goals
├── body_measurements
├── meal_logs
└── workout_logs

---

# 8. Security

Every user-owned table must:

- Enable Row Level Security
- Restrict access to owner
- Validate authenticated sessions
- Prevent cross-user access

---

# 9. Storage Buckets

- avatars
- progress-photos
- meal-photos

---

# 10. Indexing Strategy

Initial indexes:

- user_id
- created_at
- assessment_date
- workout_date
- meal_date

Composite indexes will be added based on query patterns.

---

# 11. Audit Strategy

Track:

- created_by
- updated_by
- timestamps
- critical business events

---

# 12. Migration Strategy

- Forward-only migrations
- Never edit applied migrations
- Seed development data separately

---

# 13. Phase 1 Deliverables

Claude Code will generate:

- Database schema
- Migration files
- RLS policies
- Storage buckets
- Seed structure

---

# 14. Future Expansion

Reserved for:

- Wearables
- Coach Portal
- Community
- Subscription
- Corporate Wellness

---

# Acceptance Criteria

This specification is complete when Claude Code can scaffold the initial Supabase database without inventing additional architecture.

---

## Revision History

| Version | Notes                             |
| ------- | --------------------------------- |
| 1.0.0   | Initial engineering specification |
