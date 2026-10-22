# 02_System_Architecture.md

> **Project:** Fitness Tracker AI
> **Version:** 1.0.0
> **Status:** Draft
> **Depends On:** 00_Project_Constitution.md, 01_Product_Vision.md

---

# Executive Summary

This document defines the high-level architecture for Fitness Tracker AI. The architecture prioritizes scalability, maintainability, security, modularity, and shared code between web and mobile applications.

---

# Architecture Goals

- Production-ready from day one
- Monorepo structure
- Shared business logic
- API-first design
- AI-provider abstraction
- Mobile-first
- Cloud-native deployment

---

# High-Level Architecture

```text
Users
   │
Web (Next.js)      Mobile (Expo)
      │
 Shared Packages (UI, Types, Validation, Utils)
      │
 Backend APIs / Edge Functions
      │
 PostgreSQL (Supabase)
      │
 Storage / Authentication / Realtime
```

---

# Monorepo Layout

```text
fitness-tracker-ai/
├── apps/
│   ├── web/
│   └── mobile/
├── packages/
│   ├── ui/
│   ├── types/
│   ├── validation/
│   ├── config/
│   ├── ai/
│   └── utils/
├── supabase/
├── docs/
└── prompts/
```

---

# Recommended Technology Stack

| Layer      | Technology                 |
| ---------- | -------------------------- |
| Monorepo   | Turborepo + pnpm           |
| Web        | Next.js + TypeScript       |
| Mobile     | Expo React Native          |
| Backend    | Supabase                   |
| Database   | PostgreSQL                 |
| Styling    | Tailwind CSS + shadcn/ui   |
| Validation | Zod                        |
| AI         | Provider abstraction layer |
| Charts     | Recharts / Victory         |

---

# Shared Packages

## ui

Reusable UI components and design tokens.

## types

Shared TypeScript interfaces.

## validation

Shared Zod schemas.

## ai

Prompt templates, provider adapters, structured response parsing.

## utils

Pure helper functions.

---

# Backend Responsibilities

- Authentication
- User profiles
- Fitness assessments
- Workout plans
- Nutrition plans
- Progress tracking
- AI orchestration
- File storage
- Notifications

---

# AI Layer

Applications never call a model directly.

Instead:

Application → AI Service → Provider Adapter → AI Model

Supported providers:

- OpenAI
- Claude
- Future providers

---

# Security Principles

- Row Level Security
- Least privilege
- Environment secrets
- Input validation
- Audit logging
- HTTPS everywhere

---

# Deployment Targets

Development

- Local machine

Production

- Vercel (Web)
- Expo (Mobile)
- Supabase
- GitHub Actions

---

# Architectural Rules

- Keep business logic out of UI.
- Share validation across client and server.
- Prefer composition.
- Avoid circular dependencies.
- Feature modules should be independent where possible.

---

# Future Expansion

Architecture should support:

- Wearables
- Health platform integrations
- Coach portal
- Corporate wellness
- Multi-language support
- Subscription system

---

# Acceptance Criteria

This architecture document is complete when future implementation documents can reference it without redefining the system structure.

_End of Document_
