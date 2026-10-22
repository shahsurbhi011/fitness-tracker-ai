# Packet 002 — Identity & Access Management (IAM)

**Repository Path**

```text
implementation/packets/002_Identity_Access_Management.md
```

| Attribute      | Value                                                  |
| -------------- | ------------------------------------------------------ |
| Packet         | 002                                                    |
| Title          | Identity & Access Management                           |
| Status         | Approved for Implementation                            |
| Classification | Core Platform Infrastructure                           |
| Priority       | P0                                                     |
| Owner          | Platform Architecture                                  |
| Reviewers      | Engineering Lead, Security Lead, Mobile Lead, Web Lead |
| Dependencies   | Packet 001 — Project Bootstrap                         |
| Target Release | v0.2.0                                                 |
| Last Updated   | 2026-06-30                                             |

---

# 1. Revision History

| Version | Date       | Author       | Status   | Description                                                                                                                                                                                       |
| ------- | ---------- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.1     | 2026-06-30 | Architecture | Draft    | Initial engineering specification                                                                                                                                                                 |
| 1.0     | TBD        | Engineering  | Approved | Ready for implementation                                                                                                                                                                          |
| 1.1     | 2026-06-30 | Architecture | Amended  | Readiness-review corrections: ADR matrix remap, folder/package alignment to ADR-001/Packet 001, error-code & API-path reconciliation, `profiles` table rename, and resolved decisions (see §9.4). |

---

# 2. Executive Summary

## 2.1 Purpose

Packet 002 defines the complete Identity and Access Management (IAM) foundation for the Fitness Tracker AI platform.

The objective of this packet is to establish a secure, scalable, provider-agnostic identity architecture supporting:

- User authentication
- User authorization
- Session lifecycle management
- Identity persistence
- Account provisioning
- Secure API access
- Cross-platform authentication
- Future enterprise expansion

This packet establishes the authoritative specification for all identity-related behavior across the platform.

No implementation may diverge from this specification without an approved Architecture Decision Record (ADR).

---

## 2.2 Goals

The IAM subsystem SHALL:

- provide secure authentication
- provide deterministic authorization
- centralize identity ownership
- minimize security attack surface
- support mobile and web clients
- support AI service authorization
- integrate with Supabase Authentication
- remain provider-abstracted where practical
- enforce least-privilege principles
- maintain complete auditability

---

## 2.3 Architectural Principles

The IAM architecture SHALL follow the following principles.

| Principle                 | Description                                                              |
| ------------------------- | ------------------------------------------------------------------------ |
| Security First            | Security overrides convenience.                                          |
| Least Privilege           | Every actor receives minimum required permissions.                       |
| Provider Abstraction      | Business logic SHALL not depend directly on authentication vendor APIs.  |
| Stateless APIs            | Backend APIs SHALL remain stateless.                                     |
| Zero Trust                | Every request SHALL be authenticated.                                    |
| Single Source of Identity | Authentication provider owns credentials. Application owns profile data. |
| Explicit Authorization    | Authorization SHALL never rely on client state.                          |
| Defense in Depth          | Multiple validation layers SHALL exist.                                  |
| Auditability              | Identity events SHALL be traceable.                                      |
| Future Compatibility      | Enterprise SSO expansion SHALL require minimal architectural change.     |

---

## 2.4 Success Criteria

Packet 002 SHALL be considered successful when:

- every authenticated request is verified
- unauthorized requests are rejected
- expired sessions are invalid
- profile ownership is enforced
- database access is protected through Row Level Security
- authentication flows are identical across Web and Mobile where applicable
- authorization rules remain deterministic
- identity lifecycle is fully documented
- security review passes
- QA acceptance checklist passes

---

# 3. Business Objectives

## 3.1 Primary Objectives

The Identity platform SHALL enable:

1. secure user onboarding
2. secure sign in
3. secure sign out
4. persistent user identity
5. multi-device support
6. session continuity
7. future premium subscriptions
8. future team accounts
9. future coaching accounts
10. enterprise readiness

---

## 3.2 Business Outcomes

| Objective                  | Expected Outcome                 |
| -------------------------- | -------------------------------- |
| Reduce onboarding friction | Higher registration completion   |
| Secure identity            | Reduced account compromise       |
| Reliable session handling  | Lower support costs              |
| Standardized authorization | Predictable engineering velocity |
| Centralized identity model | Easier feature expansion         |
| Provider abstraction       | Reduced vendor lock-in           |

---

## 3.3 Business Constraints

The IAM platform SHALL:

- require minimal operational overhead
- avoid custom password infrastructure
- avoid storing credentials
- leverage managed authentication
- support future compliance requirements
- support regional deployment expansion

---

## 3.4 Success Metrics

| Metric                      | Target                |
| --------------------------- | --------------------- |
| Authentication Success Rate | ≥99.9%                |
| Session Validation Latency  | <100 ms               |
| Unauthorized API Access     | 0 successful requests |
| Account Provision Failure   | <0.1%                 |
| Identity Sync Failure       | <0.01%                |

---

# 4. Technical Objectives

## 4.1 Platform Objectives

The system SHALL provide:

- centralized authentication
- centralized authorization
- immutable user identifiers
- deterministic identity synchronization
- secure session validation
- profile ownership enforcement
- reusable authorization middleware
- provider abstraction

---

## 4.2 Security Objectives

The IAM subsystem SHALL:

- never expose authentication secrets
- never trust client assertions
- validate every request
- enforce Row Level Security
- verify ownership before mutation
- prevent privilege escalation
- isolate user data
- reject malformed identity payloads

---

## 4.3 Maintainability Objectives

Identity logic SHALL:

- remain modular
- remain testable
- remain framework-independent where practical
- remain provider-isolated
- support future authentication providers
- minimize duplicated logic

---

## 4.4 Performance Objectives

| Operation            | Target  |
| -------------------- | ------- |
| Session verification | <100 ms |
| Token parsing        | <20 ms  |
| Authorization lookup | <25 ms  |
| Profile retrieval    | <100 ms |
| Session refresh      | <300 ms |

---

# 5. Scope

Packet 002 SHALL include the following capabilities.

## 5.1 Authentication

- User registration
- Email sign in
- Password sign in
- Session restoration
- Session refresh
- Logout
- Password reset
- Email verification
- Authentication middleware
- Token validation

> **Note (Amendment v1.1):** Packet 002 implements **email/password** authentication only. Google and Apple Sign-In (Apple Sign-In is required for the iOS release per `docs/architecture/05_Authentication_Architecture.md` §3) are explicitly **deferred** to a future packet. See §9.4-K.

---

## 5.2 Authorization

- User ownership validation
- Protected routes
- Protected APIs
- Service authorization
- Future role support
- Future permission model

---

## 5.3 Identity Management

- Profile creation
- Profile synchronization
- User metadata
- Identity lifecycle
- User status
- Account activation
- Soft deletion support

---

## 5.4 Database

This packet SHALL define:

- user profile schema
- migration specification
- indexes
- constraints
- Row Level Security
- ownership rules

---

## 5.5 Client Applications

Coverage includes:

- Web
- Mobile
- Shared packages
- Backend API layer

---

# 6. Out of Scope

The following items are explicitly excluded from Packet 002.

## 6.1 Billing

- subscriptions
- invoices
- payment methods
- Stripe integration

---

## 6.2 Social Features

- friendships
- followers
- messaging
- communities

---

## 6.3 Enterprise Features

- SAML
- SCIM
- LDAP
- Active Directory
- Organization hierarchy
- Team administration

---

## 6.4 AI Authorization

Prompt authorization is outside this packet.

Provider authentication for AI services SHALL be covered in a future packet.

---

## 6.5 Device Management

Excluded:

- trusted devices
- remote logout
- device approval
- biometric enrollment policy

---

# 7. Dependencies

Packet 002 depends upon the successful completion of Packet 001.

## 7.1 Required Infrastructure

| Dependency             | Status      |
| ---------------------- | ----------- |
| Turborepo              | Complete    |
| pnpm Workspace         | Complete    |
| TypeScript             | Complete    |
| Next.js                | Complete    |
| Expo                   | Complete    |
| Git Repository         | Complete    |
| Environment Management | Complete    |
| Shared Packages        | Initialized |

---

## 7.2 External Services

| Service                           | Purpose                         |
| --------------------------------- | ------------------------------- |
| Supabase Auth                     | Authentication                  |
| Supabase Database                 | User persistence                |
| Supabase Storage                  | Future profile assets           |
| Email Provider (Supabase-managed) | Verification and password reset |

---

## 7.3 Shared Packages

The following packages SHALL be extended in this packet.

| Package             | Responsibility                                                    |
| ------------------- | ----------------------------------------------------------------- |
| packages/types      | Identity types and shared API request/response contract types     |
| packages/config     | Auth configuration                                                |
| packages/utils      | Auth utilities and standard response/error envelope builders      |
| packages/validation | Identity validation schemas and shared request/response contracts |

> **Note (Amendment v1.1):** Shared API contracts are placed in the **existing approved packages** (`packages/types` + `packages/validation`). The approved package set is `ai, config, theme, types, utils, validation` (Packet 001 / ADR-001). A dedicated `packages/api` is **not** introduced unless a future ADR approves it.

---

# 8. Architecture References

This packet SHALL conform to all previously approved architectural documentation.

## 8.1 Primary References

| Document             | Purpose                   |
| -------------------- | ------------------------- |
| Master PRD           | Product requirements      |
| System Architecture  | System topology           |
| Design System        | UI consistency            |
| AI_CONTEXT           | AI implementation context |
| Engineering Playbook | Engineering standards     |
| Packet 001           | Bootstrap baseline        |

---

## 8.2 Architecture Layers

```mermaid
flowchart TD

Client["Web / Mobile"]

Gateway["Application Layer"]

Auth["Authentication Layer"]

Authorization["Authorization Layer"]

Domain["Business Services"]

Database["Supabase Database"]

RLS["Row Level Security"]

Client --> Gateway
Gateway --> Auth
Auth --> Authorization
Authorization --> Domain
Domain --> Database
Database --> RLS
```

---

## 8.3 Identity Ownership Model

```mermaid
flowchart LR

User

SupabaseAuth["Supabase Auth"]

Application["Application Profile"]

ProtectedResources["Protected Resources"]

User --> SupabaseAuth
SupabaseAuth --> Application
Application --> ProtectedResources
```

---

## 8.4 Architectural Constraints

The following constraints are mandatory.

| ID      | Constraint                                                           |
| ------- | -------------------------------------------------------------------- |
| ARC-001 | Authentication provider SHALL own credentials.                       |
| ARC-002 | Application SHALL own profile data.                                  |
| ARC-003 | Authorization SHALL execute server-side.                             |
| ARC-004 | Row Level Security SHALL protect persisted user data.                |
| ARC-005 | Client applications SHALL never determine authorization decisions.   |
| ARC-006 | Business services SHALL consume abstracted identity interfaces only. |
| ARC-007 | Identity SHALL use immutable globally unique identifiers.            |
| ARC-008 | Identity synchronization SHALL be deterministic and idempotent.      |

---

# 9. ADR Mapping

This packet SHALL conform to the Architecture Decision Records (ADRs) previously approved for the Fitness Tracker AI platform.

No implementation defined within this packet MAY violate an approved ADR without the creation and approval of a superseding ADR.

## 9.1 ADR Traceability Matrix

| ADR     | Title (actual)           | Packet 002 Impact                                                                                                                | Compliance Requirement |
| ------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| ADR-001 | Monorepo Strategy        | Shared IAM contracts SHALL reside in the approved monorepo packages; no top-level app/service directories.                       | Mandatory              |
| ADR-002 | Backend Architecture     | Authentication SHALL integrate through Next.js Route Handlers → Service Layer → Supabase; mobile consumes the same deployed API. | Mandatory              |
| ADR-003 | UI Strategy              | Auth UI SHALL use shadcn/ui (web) and React Native components (mobile); no shared UI component library.                          | Mandatory              |
| ADR-004 | Data Access Strategy     | Persistence SHALL be Supabase-first (Supabase client + SQL migrations + generated types + RLS); no ORM introduced.               | Mandatory              |
| ADR-005 | AI Provider Strategy     | Not directly applicable to IAM; IAM SHALL NOT introduce AI-provider coupling.                                                    | Informational          |
| ADR-006 | Background AI Processing | Not directly applicable to IAM; any long-running work SHALL follow the async job pattern.                                        | Informational          |
| ADR-007 | Data Fetching Strategy   | Client session/server state SHALL be managed via TanStack Query on web and mobile.                                               | Mandatory              |
| ADR-008 | Notification Strategy    | Not directly applicable; auth emails (verification/reset) SHALL use Supabase-managed email.                                      | Informational          |

> **Note (Amendment v1.1):** This matrix is corrected to the ADRs that actually exist in `adr/`. API design, validation, and security standards referenced throughout this packet derive from the architecture specifications — `docs/architecture/06_API_Architecture.md`, `docs/architecture/05_Authentication_Architecture.md`, and `docs/architecture/04_Database_Architecture.md` — **not** from ADRs. There is no standalone "Technology Stack", "Shared Package Strategy", "Provider-Abstraction Layer", "API Design Standards", "Validation Strategy", or "Security Baseline" ADR; compliance for those areas is traced to those documents.

---

## 9.2 Traceability Requirements

Every implementation artifact SHALL trace back to:

- Master PRD
- Architecture Documentation
- Applicable ADR
- Packet Requirement Identifier
- Test Case Identifier

---

## 9.3 Requirement Identifier Convention

Requirement identifiers SHALL use the following format:

```text
IAM-FR-###
IAM-NFR-###
IAM-SEC-###
IAM-AUTH-###
IAM-API-###
IAM-DB-###
IAM-QA-###
```

Example:

```text
IAM-FR-001
IAM-AUTH-014
IAM-SEC-022
```

---

## 9.4 Reconciliation Notes & Resolved Decisions (Amendment v1.1)

This subsection records the corrections and decisions applied during the implementation-readiness review. Where this subsection conflicts with earlier text, **this subsection governs**.

**A. Structure & packages.** Backend services, repositories, and middleware live inside `apps/web/src/server/**` (ADR-002). Migrations live in `supabase/migrations/**` (Packet 001). No top-level `services/`, `middleware/`, or `database/` directories. The approved package set is `ai, config, theme, types, utils, validation`; **no `packages/api`** is created — shared contracts go in `packages/types` (types) and `packages/validation` (schemas).

**B. Identity table = `profiles`.** The application profile table is named `profiles` (canonical per `04_Database_Architecture.md`). `auth.users` (Supabase Auth) is the system of record for identity; the `users` entity in doc 04 is satisfied by `auth.users`. `user_preferences` and the additional profile attributes in `05_Authentication_Architecture.md` §9 (age, gender, height, weight, goals) are **deferred** to a later packet. IDs use **UUID v7 (fallback v4)** per doc 04 §3.

**C. Foreign key.** `profiles.auth_user_id` is a foreign key to `auth.users(id)` with `ON DELETE CASCADE`. Application-level deletion is soft (`deleted_at`); hard deletion of the auth user cascades the profile.

**D. RLS predicates.** `profiles` policies use `auth.uid() = auth_user_id` for SELECT/INSERT/UPDATE/DELETE. Future user-owned tables store `owner_id` referencing `profiles.id`; their policies resolve the current profile via a stable, indexed helper (e.g. a `SECURITY DEFINER` function or `(select id from profiles where auth_user_id = auth.uid())`). `auth_user_id` is indexed (already unique) to keep this lookup fast.

**E. Profile provisioning (canonical).** A Postgres `AFTER INSERT` trigger on `auth.users` (function marked `SECURITY DEFINER`) performs an **idempotent upsert** into `profiles`, satisfying IAM-FR-005/016/019. Migration `0001_create_profiles` includes this function and trigger.

**F. Session storage & transport.** Web uses httpOnly cookies via `@supabase/ssr` (server reads the session in Route Handlers/middleware). Mobile persists the Supabase session in `expo-secure-store` and attaches the bearer token to API calls; refresh uses the Supabase client. Every request is validated server-side (zero-trust); client state is never authoritative.

**G. Client server-state (ADR-007).** Auth/session and all server data are managed via **TanStack Query** on web and mobile, exposed through an auth/session provider. No data fetching occurs directly in UI components.

**H. API path & envelope.** Base path is `/api/v1` (Packet 001 / `06_API_Architecture.md` §3). The success and error envelopes include `meta.requestId` and `meta.timestamp`; `@fitness/utils` `success()` and `failure()` are extended to populate `meta` (the error envelope now carries `meta`).

**I. Error codes.** The canonical `ApiErrorCode` union is reused and extended with the additive value `SESSION_EXPIRED` (see §29.4).

**J. Password policy.** Minimum 12 characters per `05_Authentication_Architecture.md` §7, enforced via Supabase Auth configuration **and** the shared validation schema.

**K. OAuth deferral.** Google and Apple Sign-In are deferred to a future packet (Apple Sign-In is required for the iOS release per doc 05 §3). Packet 002 ships email/password only. This is an explicit, approved deferral.

**L. Validation bounds.** `display_name`: optional, ≤ 80 characters. `avatar_url`: optional, valid `http(s)` URL, ≤ 2048 characters. Request schemas reject unknown fields (strict).

**M. Observability scope.** Packet 002 delivers **structured logging + health checks** (extending `/api/v1/health`). Full metrics, dashboards, distributed tracing, and alerting (§31) are deferred to a dedicated Observability packet; §34.3 is adjusted accordingly.

**N. Rate limiting.** Per-IP and per-account limits apply to `/api/v1/auth/login` and `/api/v1/auth/password/reset` (initial targets: 5/min/IP, 10/hour/account), returning HTTP 429 `RATE_LIMITED`. The backing store (Postgres-based vs edge) is selected during implementation.

**O. Testing toolchain (proposed — confirm before implementation).** Vitest (unit + integration), Playwright (web E2E), Maestro or Detox (mobile E2E), with Supabase local for RLS/integration tests. This is the only decision in this amendment still requiring sign-off.

**P. PRD traceability.** The Master PRD is currently Part 1 only; until it is completed, IAM requirements trace to this packet plus the architecture specifications (§9.2 relaxed accordingly).

---

# 10. User Stories

## 10.1 Registration

### US-001

**As a new user**

I want to create an account

so that I can securely access the application.

**Acceptance Criteria**

- Email is validated.
- Password policy is enforced.
- Duplicate accounts are rejected.
- Verification email is generated.
- Profile record is provisioned.

---

### US-002

**As a user**

I want my profile to be created automatically

so that I can immediately use the application after verification.

Acceptance Criteria

- Profile creation is automatic.
- User identifier remains immutable.
- Duplicate profiles never exist.

---

## 10.2 Authentication

### US-003

As a user

I want to sign in securely

so that my data is protected.

Acceptance Criteria

- Credentials are validated.
- Invalid credentials are rejected.
- Sessions are created.
- Authentication state is synchronized.

---

### US-004

As a user

I want my session restored automatically

so I do not repeatedly log in.

Acceptance Criteria

- Valid sessions restore automatically.
- Expired sessions refresh when permitted.
- Invalid sessions terminate gracefully.

---

### US-005

As a user

I want to sign out

so my account remains secure.

Acceptance Criteria

- Session is revoked.
- Cached identity is cleared.
- Protected resources become inaccessible.

---

## 10.3 Password Recovery

### US-006

As a user

I want to reset my password

if I forget it.

Acceptance Criteria

- Reset email is issued.
- Reset link expires.
- Password policy is enforced.
- Previous credentials become invalid.

---

## 10.4 Authorization

### US-007

As an authenticated user

I should only access my own information.

Acceptance Criteria

- Cross-user access is denied.
- Ownership is verified.
- Unauthorized mutations fail.

---

### US-008

As the platform

I must prevent privilege escalation.

Acceptance Criteria

- Client roles are ignored.
- Authorization occurs server-side.
- Row Level Security prevents unauthorized access.

---

## 10.5 Future Compatibility

### US-009

As a future administrator

I want role support

without redesigning authentication.

Acceptance Criteria

- Role model is extensible.
- Current implementation remains least privilege.

---

# 11. Functional Requirements

## 11.1 Registration

| ID         | Requirement                                            |
| ---------- | ------------------------------------------------------ |
| IAM-FR-001 | The system SHALL support email registration.           |
| IAM-FR-002 | Email SHALL be unique.                                 |
| IAM-FR-003 | Password policy SHALL be enforced.                     |
| IAM-FR-004 | Verification SHALL be required before full activation. |
| IAM-FR-005 | Registration SHALL provision a profile record.         |

---

## 11.2 Authentication

| ID         | Requirement                                                   |
| ---------- | ------------------------------------------------------------- |
| IAM-FR-006 | The system SHALL authenticate registered users.               |
| IAM-FR-007 | Invalid credentials SHALL be rejected.                        |
| IAM-FR-008 | Successful authentication SHALL establish a session.          |
| IAM-FR-009 | Authentication SHALL return standardized identity metadata.   |
| IAM-FR-010 | Session restoration SHALL occur when valid credentials exist. |

---

## 11.3 Authorization

| ID         | Requirement                                            |
| ---------- | ------------------------------------------------------ |
| IAM-FR-011 | Every protected request SHALL require authentication.  |
| IAM-FR-012 | Ownership SHALL be validated.                          |
| IAM-FR-013 | Authorization SHALL execute server-side.               |
| IAM-FR-014 | Unauthorized requests SHALL return appropriate errors. |
| IAM-FR-015 | Authorization SHALL remain deterministic.              |

---

## 11.4 Identity Synchronization

| ID         | Requirement                                  |
| ---------- | -------------------------------------------- |
| IAM-FR-016 | Profile synchronization SHALL be idempotent. |
| IAM-FR-017 | Immutable identifiers SHALL never change.    |
| IAM-FR-018 | Identity metadata SHALL remain consistent.   |
| IAM-FR-019 | Synchronization SHALL be transactional.      |

---

## 11.5 Session Management

| ID         | Requirement                                    |
| ---------- | ---------------------------------------------- |
| IAM-FR-020 | Sessions SHALL expire.                         |
| IAM-FR-021 | Expired sessions SHALL not authorize requests. |
| IAM-FR-022 | Refresh SHALL follow provider policy.          |
| IAM-FR-023 | Logout SHALL invalidate the active session.    |

---

## 11.6 Profile Management

| ID         | Requirement                                            |
| ---------- | ------------------------------------------------------ |
| IAM-FR-024 | Profiles SHALL be uniquely associated with identities. |
| IAM-FR-025 | Duplicate profiles SHALL be impossible.                |
| IAM-FR-026 | Profile ownership SHALL be immutable.                  |
| IAM-FR-027 | Soft deletion SHALL preserve referential integrity.    |

---

# 12. Non-Functional Requirements

## 12.1 Availability

| ID          | Requirement                                                       |
| ----------- | ----------------------------------------------------------------- |
| IAM-NFR-001 | Authentication services SHALL achieve ≥99.9% availability.        |
| IAM-NFR-002 | Authorization SHALL degrade gracefully during transient failures. |

---

## 12.2 Performance

| ID          | Requirement                                                         |
| ----------- | ------------------------------------------------------------------- |
| IAM-NFR-003 | Session validation SHALL complete within 100 ms under nominal load. |
| IAM-NFR-004 | Authorization checks SHALL complete within 25 ms.                   |
| IAM-NFR-005 | Identity lookup SHALL complete within 100 ms.                       |

---

## 12.3 Scalability

| ID          | Requirement                                                     |
| ----------- | --------------------------------------------------------------- |
| IAM-NFR-006 | Identity services SHALL support horizontal application scaling. |
| IAM-NFR-007 | Authentication SHALL remain stateless.                          |
| IAM-NFR-008 | Authorization SHALL not require sticky sessions.                |

---

## 12.4 Reliability

| ID          | Requirement                                                              |
| ----------- | ------------------------------------------------------------------------ |
| IAM-NFR-009 | Profile synchronization SHALL be retry-safe.                             |
| IAM-NFR-010 | Duplicate provisioning SHALL not occur.                                  |
| IAM-NFR-011 | Identity corruption SHALL be prevented through transactional operations. |

---

## 12.5 Maintainability

| ID          | Requirement                                          |
| ----------- | ---------------------------------------------------- |
| IAM-NFR-012 | Identity logic SHALL be modular.                     |
| IAM-NFR-013 | Shared contracts SHALL be versioned.                 |
| IAM-NFR-014 | Business services SHALL remain provider-independent. |

---

## 12.6 Security

| ID          | Requirement                                            |
| ----------- | ------------------------------------------------------ |
| IAM-NFR-015 | Credentials SHALL never be stored by the application.  |
| IAM-NFR-016 | Secrets SHALL never be exposed to clients.             |
| IAM-NFR-017 | Authentication SHALL require TLS-protected transport.  |
| IAM-NFR-018 | Authorization SHALL follow least-privilege principles. |

---

# 13. Authentication Architecture

## 13.1 Overview

Authentication SHALL be delegated to the approved identity provider.

The application SHALL own authorization and profile persistence.

Business logic SHALL communicate exclusively through the platform authentication abstraction layer.

Direct dependencies on provider SDKs outside the designated authentication module are prohibited.

---

## 13.2 Logical Architecture

```mermaid
flowchart LR

User

Client["Web / Mobile"]

AuthGateway["Authentication Layer"]

Provider["Supabase Auth"]

Identity["Identity Service"]

Profile["Profile Repository"]

API["Protected APIs"]

Database[(Database)]

User --> Client

Client --> AuthGateway

AuthGateway --> Provider

Provider --> Identity

Identity --> Profile

Profile --> Database

Identity --> API
```

---

## 13.3 Authentication Components

| Component               | Responsibility           |
| ----------------------- | ------------------------ |
| Authentication Provider | Identity verification    |
| Authentication Layer    | Provider abstraction     |
| Identity Service        | Identity synchronization |
| Session Manager         | Session lifecycle        |
| Authorization Layer     | Permission enforcement   |
| Profile Repository      | User persistence         |

---

## 13.4 Authentication Flow

```mermaid
sequenceDiagram

participant User

participant Client

participant Auth

participant Provider

participant Identity

participant Database

User->>Client: Enter credentials

Client->>Auth: Authentication request

Auth->>Provider: Validate credentials

Provider-->>Auth: Identity

Auth->>Identity: Synchronize profile

Identity->>Database: Upsert profile

Database-->>Identity: Success

Identity-->>Client: Authenticated session
```

---

## 13.5 Identity Ownership

| Resource           | System of Record        |
| ------------------ | ----------------------- |
| Credentials        | Authentication Provider |
| Password           | Authentication Provider |
| Email Verification | Authentication Provider |
| Session Tokens     | Authentication Provider |
| User Profile       | Application Database    |
| Preferences        | Application Database    |
| Fitness Data       | Application Database    |

---

## 13.6 Identity Model

Each authenticated user SHALL possess:

- immutable user identifier
- verified email
- profile identifier
- authentication metadata
- creation timestamp
- last authentication timestamp
- account status

---

## 13.7 Authentication States

| State          | Description                    |
| -------------- | ------------------------------ |
| Anonymous      | No authenticated identity      |
| Authenticating | Credentials under verification |
| Authenticated  | Valid session established      |
| Refreshing     | Session renewal in progress    |
| Expired        | Session invalid                |
| Logged Out     | Identity removed               |

---

## 13.8 State Transition Diagram

```mermaid
stateDiagram-v2

[*] --> Anonymous

Anonymous --> Authenticating

Authenticating --> Authenticated

Authenticated --> Refreshing

Refreshing --> Authenticated

Authenticated --> LoggedOut

Refreshing --> Expired

Expired --> Anonymous

LoggedOut --> Anonymous
```

---

## 13.9 Authentication Invariants

The following SHALL always hold true:

| ID           | Invariant                                                                    |
| ------------ | ---------------------------------------------------------------------------- |
| IAM-AUTH-001 | Every authenticated identity has exactly one immutable identifier.           |
| IAM-AUTH-002 | Every authenticated profile maps to exactly one identity.                    |
| IAM-AUTH-003 | Anonymous users SHALL never access protected resources.                      |
| IAM-AUTH-004 | Session validation SHALL precede authorization.                              |
| IAM-AUTH-005 | Identity synchronization SHALL complete before protected application access. |
| IAM-AUTH-006 | Provider identity SHALL remain the authoritative source for credentials.     |

---

# 14. Authorization Architecture

## 14.1 Overview

Authorization SHALL determine whether an authenticated identity is permitted to perform a requested operation on a protected resource.

Authentication establishes identity.

Authorization grants or denies access.

These responsibilities SHALL remain logically separated.

---

## 14.2 Authorization Principles

| ID            | Principle               | Requirement                                                        |
| ------------- | ----------------------- | ------------------------------------------------------------------ |
| IAM-AUTHZ-001 | Least Privilege         | Access SHALL default to deny.                                      |
| IAM-AUTHZ-002 | Server Authority        | Authorization SHALL execute server-side only.                      |
| IAM-AUTHZ-003 | Resource Ownership      | Ownership SHALL be validated before mutation.                      |
| IAM-AUTHZ-004 | Explicit Permissions    | Permissions SHALL never be inferred from client state.             |
| IAM-AUTHZ-005 | Deterministic Decisions | Identical requests SHALL produce identical authorization outcomes. |
| IAM-AUTHZ-006 | Auditability            | Authorization outcomes SHALL be traceable.                         |

---

## 14.3 Authorization Flow

```mermaid
flowchart LR

A[Client Request]
    --> B[Authentication Validation]

B --> C{Authenticated?}

C -->|No| D[401 Unauthorized]

C -->|Yes| E[Authorization Service]

E --> F{Authorized?}

F -->|No| G[403 Forbidden]

F -->|Yes| H[Business Service]

H --> I[(Database)]

I --> J[Response]
```

---

## 14.4 Authorization Layers

| Layer                 | Responsibility                     |
| --------------------- | ---------------------------------- |
| Client                | Present credentials only           |
| Middleware            | Verify authentication              |
| Authorization Service | Validate ownership and permissions |
| Business Service      | Execute business logic             |
| Database              | Enforce Row Level Security         |

---

## 14.5 Permission Model

Packet 002 establishes a minimal permission model.

Future role expansion SHALL NOT require redesign of authentication.

| Permission      | Description                               |
| --------------- | ----------------------------------------- |
| self:read       | Read own resources                        |
| self:update     | Update own resources                      |
| self:delete     | Soft delete own resources where permitted |
| session:create  | Create authenticated session              |
| session:refresh | Refresh active session                    |
| session:destroy | Terminate active session                  |

No administrative permissions are introduced in this packet.

---

## 14.6 Resource Ownership Rules

| Resource        | Owner              | Enforcement |
| --------------- | ------------------ | ----------- |
| User Profile    | Authenticated User | Required    |
| Goals           | Authenticated User | Required    |
| Workouts        | Authenticated User | Required    |
| Nutrition Logs  | Authenticated User | Required    |
| AI History      | Authenticated User | Required    |
| Uploaded Assets | Authenticated User | Required    |

---

## 14.7 Authorization Decision Matrix

| Scenario                                           | Result |
| -------------------------------------------------- | ------ |
| Anonymous requests protected endpoint              | Deny   |
| Invalid token                                      | Deny   |
| Expired session                                    | Deny   |
| Authenticated user accesses own profile            | Allow  |
| Authenticated user accesses another user's profile | Deny   |
| Authenticated user modifies another user's data    | Deny   |
| Authenticated user deletes own permitted resource  | Allow  |
| Missing ownership metadata                         | Deny   |

---

## 14.8 Future Role Expansion

Reserved role identifiers:

```text
USER
COACH
ADMIN
SUPER_ADMIN
SYSTEM
```

Packet 002 SHALL implement only the **USER** role.

Role infrastructure SHALL remain extensible.

---

# 15. Session Lifecycle

## 15.1 Overview

A session represents an authenticated interaction between a user and the platform.

Session management SHALL remain stateless at the application layer.

---

## 15.2 Session States

```mermaid
stateDiagram-v2

[*] --> Created

Created --> Active

Active --> Refreshing

Refreshing --> Active

Active --> Expired

Expired --> Destroyed

Active --> Destroyed

Destroyed --> [*]
```

---

## 15.3 Session Lifecycle Requirements

| ID              | Requirement                                                         |
| --------------- | ------------------------------------------------------------------- |
| IAM-SESSION-001 | Sessions SHALL be established only after successful authentication. |
| IAM-SESSION-002 | Every session SHALL map to exactly one identity.                    |
| IAM-SESSION-003 | Expired sessions SHALL not authorize requests.                      |
| IAM-SESSION-004 | Session refresh SHALL preserve identity.                            |
| IAM-SESSION-005 | Logout SHALL terminate the active session.                          |
| IAM-SESSION-006 | Session restoration SHALL require valid provider credentials.       |

---

## 15.4 Session Flow

```mermaid
sequenceDiagram

participant Client
participant Auth
participant Provider
participant API

Client->>Auth: Existing Session

Auth->>Provider: Validate

Provider-->>Auth: Valid

Auth->>API: Authenticated Request

API-->>Client: Response
```

---

## 15.5 Session Expiration

The application SHALL:

- reject expired sessions
- clear cached identity state
- redirect protected clients to authentication
- preserve non-sensitive application state where possible

---

## 15.6 Session Refresh

Session refresh SHALL:

- occur transparently when supported
- preserve user identity
- preserve authorization context
- fail securely
- never bypass authentication validation

---

## 15.7 Logout Requirements

Logout SHALL:

- invalidate local session state
- clear cached authentication metadata
- remove authorization context
- redirect clients to anonymous state

---

## 15.8 Session Security Requirements

| Requirement ID  | Requirement                                                 |
| --------------- | ----------------------------------------------------------- |
| IAM-SESSION-007 | Session identifiers SHALL never appear in application logs. |
| IAM-SESSION-008 | Session validation SHALL precede business logic.            |
| IAM-SESSION-009 | Session state SHALL not be client-authoritative.            |
| IAM-SESSION-010 | Invalid sessions SHALL terminate immediately.               |

---

# 16. Database Design

## 16.1 Overview

The application SHALL maintain user profile data independently from the authentication provider.

Authentication data SHALL NOT be duplicated.

---

## 16.2 Entity Relationship Diagram

```mermaid
erDiagram

AUTH_USER ||--|| PROFILE : owns

PROFILE {

UUID id PK

UUID auth_user_id UK

TEXT email

TEXT display_name

TEXT avatar_url

BOOLEAN onboarding_completed

TIMESTAMP created_at

TIMESTAMP updated_at

TIMESTAMP deleted_at

}
```

---

## 16.3 Primary Entity

### profiles

| Column               | Type      | Constraints      |
| -------------------- | --------- | ---------------- |
| id                   | UUID      | Primary Key      |
| auth_user_id         | UUID      | Unique, Not Null |
| email                | TEXT      | Not Null         |
| display_name         | TEXT      | Nullable         |
| avatar_url           | TEXT      | Nullable         |
| onboarding_completed | BOOLEAN   | Default FALSE    |
| created_at           | TIMESTAMP | Not Null         |
| updated_at           | TIMESTAMP | Not Null         |
| deleted_at           | TIMESTAMP | Nullable         |

---

## 16.4 Constraints

| Constraint   | Requirement          |
| ------------ | -------------------- |
| PK           | Primary key required |
| auth_user_id | Unique               |
| email        | Required             |
| deleted_at   | Nullable             |
| created_at   | Immutable            |
| updated_at   | Mutable              |

---

## 16.5 Index Strategy

| Index            | Purpose                |
| ---------------- | ---------------------- |
| PK(id)           | Primary lookup         |
| UK(auth_user_id) | Identity lookup        |
| IDX(email)       | Profile lookup         |
| IDX(created_at)  | Administrative queries |
| IDX(updated_at)  | Synchronization        |

---

## 16.6 Data Ownership

| Data               | Owner                   |
| ------------------ | ----------------------- |
| Credentials        | Authentication Provider |
| Email Verification | Authentication Provider |
| User Profile       | Application             |
| Avatar URL         | Application             |
| Preferences        | Application             |
| Fitness Records    | Application             |

---

## 16.7 Referential Integrity

All future user-owned tables SHALL reference:

```text
profiles.id
```

Foreign key deletion policy SHALL preserve audit integrity.

Soft deletion SHALL be preferred.

---

# 17. SQL Migration 0001

## 17.1 Migration Metadata

| Attribute          | Value                |
| ------------------ | -------------------- |
| Migration          | 0001_create_profiles |
| Category           | Schema               |
| Packet             | 002                  |
| Rollback Supported | Yes                  |

---

## 17.2 Migration Objectives

Migration SHALL:

- create user profile table
- define constraints
- define indexes
- enable Row Level Security
- prepare ownership enforcement

---

## 17.3 Logical Migration Sequence

```text
1. Create table

2. Create constraints

3. Create indexes

4. Enable RLS

5. Create policies

6. Validate schema
```

---

## 17.4 Expected Schema Contract

```text
Table:

profiles

Primary Key:

id

Unique:

auth_user_id

Indexes:

email

created_at

updated_at

RLS:

Enabled

Ownership:

Required
```

---

## 17.5 Migration Validation Checklist

| Validation               | Expected |
| ------------------------ | -------- |
| Table exists             | PASS     |
| Primary key exists       | PASS     |
| Unique constraint exists | PASS     |
| Indexes exist            | PASS     |
| RLS enabled              | PASS     |
| Policies installed       | PASS     |

---

# 18. Row Level Security Policy Matrix

## 18.1 Overview

Every user-owned table SHALL enforce Row Level Security (RLS).

Application-layer authorization SHALL NOT replace database authorization.

Both SHALL operate together.

---

## 18.2 Policy Matrix

| Table           | SELECT     | INSERT     | UPDATE     | DELETE     |
| --------------- | ---------- | ---------- | ---------- | ---------- |
| profiles        | Owner Only | Owner Only | Owner Only | Owner Only |
| goals*          | Owner Only | Owner Only | Owner Only | Owner Only |
| workouts*       | Owner Only | Owner Only | Owner Only | Owner Only |
| nutrition_logs* | Owner Only | Owner Only | Owner Only | Owner Only |
| ai_history*     | Owner Only | Owner Only | Owner Only | Owner Only |

\* Future packet entities.

---

## 18.3 Ownership Rule

Every protected table SHALL contain an immutable ownership reference.

```text
owner_id

↓

profiles.id
```

---

## 18.4 RLS Evaluation Flow

```mermaid
flowchart TD

Request

--> Session

--> Identity

--> Owner Validation

--> RLS Policy

--> Database Operation

--> Response
```

---

## 18.5 RLS Requirements

| ID         | Requirement                                                          |
| ---------- | -------------------------------------------------------------------- |
| IAM-DB-001 | RLS SHALL be enabled on every protected table.                       |
| IAM-DB-002 | Anonymous access SHALL be denied.                                    |
| IAM-DB-003 | Ownership SHALL be evaluated for every operation.                    |
| IAM-DB-004 | Policies SHALL be deterministic.                                     |
| IAM-DB-005 | RLS SHALL remain enabled in all deployment environments.             |
| IAM-DB-006 | Administrative bypasses SHALL require explicit future specification. |

---

## 18.6 Database Security Invariants

The following SHALL always hold true:

- Protected tables SHALL enforce RLS.
- Ownership SHALL be immutable.
- Cross-user reads SHALL be impossible.
- Cross-user writes SHALL be impossible.
- Anonymous access SHALL be denied.
- Application authorization SHALL complement—not replace—database authorization.

---

# 19. API Contracts

## 19.1 Overview

This section defines the canonical API contracts for Identity & Access Management.

All IAM endpoints SHALL:

- use HTTPS
- exchange JSON payloads
- use UTF-8 encoding
- require schema validation
- return standardized error responses
- remain backward compatible within a major API version

---

## 19.2 API Standards

| Attribute      | Requirement                        |
| -------------- | ---------------------------------- |
| Protocol       | HTTPS                              |
| Format         | JSON                               |
| Encoding       | UTF-8                              |
| Authentication | Bearer Token (protected endpoints) |
| Idempotency    | Required where applicable          |
| Versioning     | `/api/v1`                          |
| Time Format    | ISO-8601 UTC                       |

---

## 19.3 Endpoint Inventory

| Endpoint                      | Method | Authentication | Purpose                        |
| ----------------------------- | ------ | -------------- | ------------------------------ |
| `/api/v1/auth/register`       | POST   | No             | Register a new user            |
| `/api/v1/auth/login`          | POST   | No             | Authenticate user              |
| `/api/v1/auth/logout`         | POST   | Yes            | End active session             |
| `/api/v1/auth/session`        | GET    | Yes            | Retrieve current session       |
| `/api/v1/auth/refresh`        | POST   | Yes            | Refresh session                |
| `/api/v1/auth/password/reset` | POST   | No             | Initiate password reset        |
| `/api/v1/auth/profile`        | GET    | Yes            | Retrieve authenticated profile |
| `/api/v1/auth/profile`        | PATCH  | Yes            | Update authenticated profile   |

---

## 19.4 Request Contract Requirements

Every request SHALL include:

| Field          | Requirement                      |
| -------------- | -------------------------------- |
| Content-Type   | `application/json`               |
| Accept         | `application/json`               |
| Authorization  | Required for protected endpoints |
| Correlation ID | Optional, if provided by client  |
| Body           | Valid JSON                       |

---

## 19.5 Standard Success Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid",
    "timestamp": "ISO-8601"
  }
}
```

---

## 19.6 Standard Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication failed."
  },
  "meta": {
    "requestId": "uuid",
    "timestamp": "ISO-8601"
  }
}
```

---

## 19.7 HTTP Status Code Matrix

| Status | Meaning               | Usage                                    |
| ------ | --------------------- | ---------------------------------------- |
| 200    | OK                    | Successful request                       |
| 201    | Created               | Resource created                         |
| 204    | No Content            | Successful request without response body |
| 400    | Bad Request           | Validation failure                       |
| 401    | Unauthorized          | Authentication required or failed        |
| 403    | Forbidden             | Authorization failed                     |
| 404    | Not Found             | Resource not found                       |
| 409    | Conflict              | Duplicate or conflicting resource        |
| 422    | Unprocessable Entity  | Semantically invalid request             |
| 429    | Too Many Requests     | Rate limit exceeded                      |
| 500    | Internal Server Error | Unexpected server error                  |

---

## 19.8 API Invariants

| ID          | Requirement                                               |
| ----------- | --------------------------------------------------------- |
| IAM-API-001 | Protected endpoints SHALL require authentication.         |
| IAM-API-002 | Responses SHALL follow the standard envelope.             |
| IAM-API-003 | Errors SHALL use standardized error codes.                |
| IAM-API-004 | API contracts SHALL be versioned.                         |
| IAM-API-005 | Breaking changes SHALL require a major version increment. |

---

# 20. Validation Rules

## 20.1 Overview

All external inputs SHALL be validated before entering the business domain.

Validation SHALL be centralized through shared validation schemas.

---

## 20.2 Validation Pipeline

```mermaid
flowchart LR

Client Input
    --> Schema Validation
    --> Business Validation
    --> Authorization Validation
    --> Domain Service
```

---

## 20.3 General Validation Rules

| ID          | Rule                                                    |
| ----------- | ------------------------------------------------------- |
| IAM-VAL-001 | Unknown fields MAY be rejected according to API policy. |
| IAM-VAL-002 | Required fields SHALL be present.                       |
| IAM-VAL-003 | Empty strings SHALL be rejected where not permitted.    |
| IAM-VAL-004 | Invalid UUID values SHALL be rejected.                  |
| IAM-VAL-005 | Invalid email formats SHALL be rejected.                |
| IAM-VAL-006 | Invalid JSON SHALL return HTTP 400.                     |
| IAM-VAL-007 | Validation SHALL occur before authorization.            |

---

## 20.4 Registration Validation

| Field        | Rule                                     |
| ------------ | ---------------------------------------- |
| Email        | Required, valid format                   |
| Password     | Required, compliant with password policy |
| Display Name | Optional, length constrained             |
| Avatar URL   | Optional, valid URL format if provided   |

---

## 20.5 Profile Validation

| Field           | Rule                                |
| --------------- | ----------------------------------- |
| Display Name    | Optional, maximum configured length |
| Avatar URL      | Optional, valid URL                 |
| Onboarding Flag | Boolean only                        |

---

## 20.6 Immutable Fields

The following fields SHALL NOT be modified by clients:

- User Identifier
- Authentication Identifier
- Account Creation Timestamp
- Email Verification Status
- Provider Metadata

---

## 20.7 Validation Failure Behavior

| Condition              | Response |
| ---------------------- | -------- |
| Invalid JSON           | 400      |
| Missing required field | 400      |
| Invalid schema         | 422      |
| Invalid UUID           | 422      |
| Invalid authentication | 401      |

---

# 21. Service Layer Design

## 21.1 Overview

Identity-related business logic SHALL be encapsulated within dedicated services.

Services SHALL remain independent of transport protocols and user interface frameworks.

---

## 21.2 Service Responsibilities

| Service                | Responsibility                     |
| ---------------------- | ---------------------------------- |
| Authentication Service | Coordinate authentication flow     |
| Authorization Service  | Evaluate permissions and ownership |
| Identity Service       | Synchronize identity records       |
| Profile Service        | Manage application profile data    |
| Session Service        | Manage session lifecycle           |

---

## 21.3 Layered Architecture

```mermaid
flowchart TD

API Layer
    --> Middleware
    --> Application Services
    --> Repository Layer
    --> Database
```

---

## 21.4 Service Design Principles

| Principle             | Requirement                                      |
| --------------------- | ------------------------------------------------ |
| Single Responsibility | Each service SHALL own one business capability.  |
| Dependency Inversion  | Services SHALL depend on abstractions.           |
| Statelessness         | Services SHALL remain stateless where practical. |
| Testability           | Services SHALL be independently testable.        |
| Idempotency           | Repeatable operations SHALL be safe.             |

---

## 21.5 Service Interaction Rules

- Services SHALL communicate through defined interfaces.
- Services SHALL NOT directly manipulate transport objects.
- Services SHALL NOT bypass authorization.
- Services SHALL NOT directly depend on UI frameworks.
- Services SHALL NOT duplicate validation logic.

---

## 21.6 Repository Responsibilities

Repositories SHALL:

- abstract persistence operations
- isolate database technology
- expose deterministic interfaces
- avoid business logic
- support transactional operations

---

## 21.7 Transaction Boundaries

Transactions SHALL be used for:

- profile provisioning
- identity synchronization
- ownership-sensitive mutations
- multi-entity persistence operations

Read-only operations SHOULD avoid unnecessary transactions.

---

# 22. Middleware Design

## 22.1 Overview

Middleware SHALL provide cross-cutting concerns prior to application service execution.

Middleware SHALL remain composable and deterministic.

---

## 22.2 Middleware Execution Order

```mermaid
flowchart LR

Request
    --> Correlation
    --> Logging
    --> Authentication
    --> Validation
    --> Authorization
    --> Rate Limiting
    --> Application Service
```

---

## 22.3 Middleware Components

| Middleware     | Responsibility                         |
| -------------- | -------------------------------------- |
| Correlation    | Assign or propagate request identifier |
| Logging        | Record request metadata                |
| Authentication | Verify authenticated identity          |
| Validation     | Validate request schema                |
| Authorization  | Verify permissions                     |
| Rate Limiting  | Enforce request limits                 |
| Error Handler  | Standardize failure responses          |

---

## 22.4 Authentication Middleware Requirements

| ID         | Requirement                            |
| ---------- | -------------------------------------- |
| IAM-MW-001 | Extract authentication credentials.    |
| IAM-MW-002 | Validate session.                      |
| IAM-MW-003 | Reject invalid identities.             |
| IAM-MW-004 | Attach authenticated identity context. |

---

## 22.5 Authorization Middleware Requirements

| ID         | Requirement                          |
| ---------- | ------------------------------------ |
| IAM-MW-005 | Execute after authentication.        |
| IAM-MW-006 | Evaluate ownership.                  |
| IAM-MW-007 | Reject unauthorized requests.        |
| IAM-MW-008 | Preserve immutable identity context. |

---

## 22.6 Middleware Invariants

- Authentication SHALL precede authorization.
- Validation SHALL occur before business execution.
- Middleware SHALL remain side-effect free where possible.
- Identity context SHALL remain immutable after authentication.

---

# 23. Folder Structure

## 23.1 Repository Layout

```text
apps/
  web/
    src/
      app/
        api/
          v1/
            auth/            # Route Handlers: register, login, logout, session, refresh, password/reset, profile
      server/
        services/            # authentication, authorization, identity, profile, session
        repositories/        # Supabase-backed persistence
        middleware/          # correlation, logging, auth, validation, authorization, rate-limiting, error handler
  mobile/
    src/                     # auth screens, session restoration, secure storage

packages/
  ai/
  config/
  theme/
  types/                     # identity types + API contract types
  utils/
  validation/                # identity + contract schemas

supabase/
  migrations/                # 0001_create_profiles.sql (RLS policies live in the migration)
  functions/
  seed/

implementation/
  packets/
```

---

## 23.2 Ownership

| Directory                      | Owner                 |
| ------------------------------ | --------------------- |
| apps/web/src/server/services   | Platform              |
| apps/web/src/server/middleware | Platform              |
| packages/types                 | Shared Infrastructure |
| packages/validation            | Shared Infrastructure |
| supabase/migrations            | Platform              |

> **Note (Amendment v1.1):** Backend services and middleware live **inside `apps/web`** (per ADR-002), and migrations live in **`supabase/migrations/`** (established by Packet 001). The earlier top-level `services/`, `middleware/`, and `database/` directories are removed to comply with ADR-001 ("applications only in `apps/`, shared libraries only in `packages/`").

---

## 23.3 Package Boundaries

Shared packages SHALL NOT import application code.

Application code MAY import shared packages.

Circular dependencies are prohibited.

---

# 24. Shared Package Updates

## 24.1 Purpose

Packet 002 introduces updates to shared packages required to support the IAM architecture.

---

## 24.2 Package Responsibilities

| Package               | Responsibility                                                              |
| --------------------- | --------------------------------------------------------------------------- |
| `packages/types`      | Shared identity models, interfaces, and API request/response contract types |
| `packages/validation` | Shared validation schemas and request/response contracts                    |
| `packages/config`     | Authentication configuration abstractions                                   |
| `packages/utils`      | Identity-related utilities and standard envelope builders                   |

---

## 24.3 Versioning Rules

| Rule                   | Requirement                      |
| ---------------------- | -------------------------------- |
| Semantic Versioning    | Required                         |
| Breaking Changes       | Major version increment          |
| Backward Compatibility | Maintained within major versions |
| Contract Documentation | Mandatory                        |

---

## 24.4 Shared Contract Requirements

Shared contracts SHALL:

- remain framework independent
- avoid runtime dependencies where practical
- maintain backward compatibility
- support web and mobile clients
- be documented with traceable identifiers

---

## 24.5 Package Quality Requirements

| ID          | Requirement                                           |
| ----------- | ----------------------------------------------------- |
| IAM-PKG-001 | Shared packages SHALL remain reusable.                |
| IAM-PKG-002 | Contracts SHALL remain deterministic.                 |
| IAM-PKG-003 | Validation SHALL be centralized.                      |
| IAM-PKG-004 | Identity abstractions SHALL prevent provider lock-in. |
| IAM-PKG-005 | Package dependencies SHALL remain acyclic.            |

---

# 25. Web Requirements

## 25.1 Overview

This section defines the Identity & Access Management requirements specific to the web application.

All requirements SHALL comply with the architecture, security, and design system specifications established in prior documentation.

---

## 25.2 Functional Requirements

| ID          | Requirement                                                                            |
| ----------- | -------------------------------------------------------------------------------------- |
| IAM-WEB-001 | The web application SHALL support user registration.                                   |
| IAM-WEB-002 | The web application SHALL support authenticated sign-in.                               |
| IAM-WEB-003 | The web application SHALL support secure sign-out.                                     |
| IAM-WEB-004 | Protected routes SHALL require authenticated sessions.                                 |
| IAM-WEB-005 | Anonymous users SHALL be redirected to authentication when accessing protected routes. |
| IAM-WEB-006 | Authenticated users SHALL bypass authentication pages when appropriate.                |

---

## 25.3 Session Requirements

| ID          | Requirement                                                                       |
| ----------- | --------------------------------------------------------------------------------- |
| IAM-WEB-007 | Session restoration SHALL occur automatically when valid credentials exist.       |
| IAM-WEB-008 | Expired sessions SHALL redirect users to authentication.                          |
| IAM-WEB-009 | Session state SHALL remain synchronized with the authentication provider.         |
| IAM-WEB-010 | Client state SHALL never be considered authoritative for authorization decisions. |

---

## 25.4 Route Protection Matrix

| Route Category | Authentication Required |
| -------------- | ----------------------- |
| Landing Page   | No                      |
| Registration   | No                      |
| Login          | No                      |
| Password Reset | No                      |
| Dashboard      | Yes                     |
| Profile        | Yes                     |
| Goals          | Yes                     |
| Nutrition      | Yes                     |
| Workouts       | Yes                     |
| AI Features    | Yes                     |
| Settings       | Yes                     |

---

## 25.5 Client Identity Context

The authenticated identity context SHALL include:

- Immutable User Identifier
- Authentication Status
- Profile Metadata
- Session Metadata
- Authorization Context

Sensitive authentication artifacts SHALL NOT be exposed to presentation components.

---

## 25.6 Navigation Requirements

Navigation SHALL:

- adapt to authentication state
- prevent unauthorized navigation
- preserve intended destinations after authentication where appropriate
- remove protected navigation after logout

---

## 25.7 Web Invariants

| ID          | Requirement                                                             |
| ----------- | ----------------------------------------------------------------------- |
| IAM-WEB-011 | Protected pages SHALL never render for anonymous users.                 |
| IAM-WEB-012 | Authorization SHALL remain server-authoritative.                        |
| IAM-WEB-013 | Authentication state SHALL remain synchronized across page transitions. |
| IAM-WEB-014 | Protected data SHALL never be rendered prior to authorization.          |

---

# 26. Mobile Requirements

## 26.1 Overview

The mobile application SHALL implement the same identity behavior as the web application while respecting mobile platform conventions.

Functional parity SHALL be maintained unless explicitly documented.

---

## 26.2 Functional Requirements

| ID          | Requirement                                                  |
| ----------- | ------------------------------------------------------------ |
| IAM-MOB-001 | The mobile application SHALL support registration.           |
| IAM-MOB-002 | The mobile application SHALL support authenticated sign-in.  |
| IAM-MOB-003 | The mobile application SHALL support password reset.         |
| IAM-MOB-004 | The mobile application SHALL support authenticated sign-out. |
| IAM-MOB-005 | Protected application areas SHALL require authentication.    |

---

## 26.3 Session Requirements

| ID          | Requirement                                                           |
| ----------- | --------------------------------------------------------------------- |
| IAM-MOB-006 | Valid sessions SHALL be restored during application launch.           |
| IAM-MOB-007 | Expired sessions SHALL require re-authentication.                     |
| IAM-MOB-008 | Session state SHALL remain synchronized with the provider.            |
| IAM-MOB-009 | Authentication failures SHALL terminate protected access immediately. |

---

## 26.4 Offline Behavior

The application SHALL:

- allow cached non-sensitive application state where appropriate
- deny access to protected operations requiring valid authentication
- synchronize identity state upon reconnect

Offline access SHALL NOT bypass authorization.

---

## 26.5 Mobile Security Requirements

| ID          | Requirement                                                                      |
| ----------- | -------------------------------------------------------------------------------- |
| IAM-MOB-010 | Authentication artifacts SHALL remain protected by platform security mechanisms. |
| IAM-MOB-011 | Sensitive identity data SHALL not be exposed through application logs.           |
| IAM-MOB-012 | Background restoration SHALL validate active sessions before granting access.    |

---

## 26.6 Mobile Invariants

- Anonymous users SHALL not access protected screens.
- Identity SHALL remain immutable throughout the application lifecycle.
- Authorization SHALL remain server authoritative.
- Cached profile data SHALL never override server authorization decisions.

---

# 27. Security Requirements

## 27.1 Overview

Identity & Access Management SHALL comply with the platform security baseline.

Security requirements defined herein are mandatory.

---

## 27.2 Security Principles

| Principle         | Requirement                                          |
| ----------------- | ---------------------------------------------------- |
| Defense in Depth  | Multiple security layers SHALL be enforced.          |
| Least Privilege   | Access SHALL default to deny.                        |
| Zero Trust        | Every request SHALL be authenticated and authorized. |
| Secure by Default | Insecure configurations SHALL be disallowed.         |
| Fail Secure       | Security failures SHALL deny access.                 |

---

## 27.3 Identity Security Requirements

| ID          | Requirement                                              |
| ----------- | -------------------------------------------------------- |
| IAM-SEC-001 | Credentials SHALL never be persisted by the application. |
| IAM-SEC-002 | Password verification SHALL remain provider-managed.     |
| IAM-SEC-003 | Identity identifiers SHALL be immutable.                 |
| IAM-SEC-004 | Authentication SHALL occur over TLS-protected channels.  |
| IAM-SEC-005 | Authentication secrets SHALL never appear in logs.       |

---

## 27.4 Authorization Security Requirements

| ID          | Requirement                                                   |
| ----------- | ------------------------------------------------------------- |
| IAM-SEC-006 | Authorization SHALL execute server-side only.                 |
| IAM-SEC-007 | Row Level Security SHALL remain enabled in every environment. |
| IAM-SEC-008 | Client-side permissions SHALL not be trusted.                 |
| IAM-SEC-009 | Ownership SHALL be validated before every protected mutation. |

---

## 27.5 Session Security

| ID          | Requirement                                            |
| ----------- | ------------------------------------------------------ |
| IAM-SEC-010 | Expired sessions SHALL be rejected.                    |
| IAM-SEC-011 | Invalid sessions SHALL terminate immediately.          |
| IAM-SEC-012 | Session restoration SHALL require provider validation. |
| IAM-SEC-013 | Session identifiers SHALL not be disclosed.            |

---

## 27.6 Data Protection

Sensitive identity data SHALL include:

- Authentication tokens
- Session identifiers
- Provider metadata
- Security-related configuration
- Internal authorization context

Such information SHALL NOT be exposed through:

- logs
- analytics
- error messages
- client-rendered views
- diagnostic responses

---

## 27.7 Security Event Requirements

The following events SHALL be auditable:

- Successful authentication
- Failed authentication
- Logout
- Authorization denial
- Password reset initiation
- Identity provisioning
- Profile updates
- Session expiration

---

## 27.8 Security Compliance Matrix

| Requirement               | Mandatory |
| ------------------------- | --------- |
| HTTPS                     | Yes       |
| Row Level Security        | Yes       |
| Server-side Authorization | Yes       |
| Immutable Identity        | Yes       |
| Standardized Errors       | Yes       |
| Audit Logging             | Yes       |

---

# 28. Accessibility Requirements

## 28.1 Overview

Identity-related user experiences SHALL conform to the platform accessibility standards.

Accessibility SHALL be considered a functional requirement.

---

## 28.2 Authentication Interfaces

Authentication interfaces SHALL:

- provide semantic structure
- support keyboard navigation
- expose descriptive labels
- provide accessible error messaging
- preserve logical focus order

---

## 28.3 Error Communication

Validation errors SHALL:

- identify affected fields
- avoid ambiguous language
- remain programmatically associated with inputs
- be understandable without color alone

---

## 28.4 Loading States

Authentication operations SHALL provide accessible feedback indicating progress.

Progress indicators SHALL not prevent assistive technology interaction beyond what is required for operational integrity.

---

## 28.5 Accessibility Requirements

| ID           | Requirement                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------- |
| IAM-A11Y-001 | Authentication interfaces SHALL support keyboard navigation.                                |
| IAM-A11Y-002 | Form controls SHALL expose accessible labels.                                               |
| IAM-A11Y-003 | Error messaging SHALL be accessible.                                                        |
| IAM-A11Y-004 | Focus management SHALL remain deterministic.                                                |
| IAM-A11Y-005 | Authentication state changes SHALL be communicated appropriately to assistive technologies. |

---

# 29. Error Handling Strategy

## 29.1 Overview

Identity-related failures SHALL produce deterministic, standardized responses.

Internal implementation details SHALL never be exposed.

---

## 29.2 Error Categories

| Category       | Description                   |
| -------------- | ----------------------------- |
| Validation     | Invalid client input          |
| Authentication | Identity verification failure |
| Authorization  | Permission denied             |
| Session        | Session invalid or expired    |
| Database       | Persistence failure           |
| Infrastructure | External dependency failure   |
| Unexpected     | Unhandled application error   |

---

## 29.3 Error Response Principles

Errors SHALL:

- use standardized error codes
- avoid implementation leakage
- remain machine-readable
- remain user-friendly where appropriate
- preserve correlation identifiers

---

## 29.4 Standard Error Codes

| Code             | Description                             |
| ---------------- | --------------------------------------- |
| VALIDATION_ERROR | Request validation failed               |
| UNAUTHORIZED     | Authentication required or unsuccessful |
| FORBIDDEN        | Authorization failed                    |
| SESSION_EXPIRED  | Session no longer valid                 |
| NOT_FOUND        | Resource unavailable                    |
| CONFLICT         | Resource conflict                       |
| RATE_LIMITED     | Request rate exceeded                   |
| INTERNAL_ERROR   | Unexpected failure                      |

> **Note (Amendment v1.1):** Codes are reconciled with the canonical `ApiErrorCode` union shipped in Packet 001 (`@fitness/types`, from `06_API_Architecture.md` §10): `VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, RATE_LIMITED, INTERNAL_ERROR`. The union is **extended** with the additive value `SESSION_EXPIRED` (used for expired-session responses, HTTP 401). No existing code is renamed or removed.

---

## 29.5 Error Handling Flow

```mermaid
flowchart LR

Request
    --> Validation
    --> Authentication
    --> Authorization
    --> Business Service
    --> Repository

Repository --> Error Handler

Error Handler --> Standard Response
```

---

## 29.6 Error Handling Requirements

| ID          | Requirement                                            |
| ----------- | ------------------------------------------------------ |
| IAM-ERR-001 | Errors SHALL be standardized.                          |
| IAM-ERR-002 | Sensitive implementation details SHALL not be exposed. |
| IAM-ERR-003 | Correlation identifiers SHALL be preserved.            |
| IAM-ERR-004 | Authentication failures SHALL return HTTP 401.         |
| IAM-ERR-005 | Authorization failures SHALL return HTTP 403.          |

---

# 30. Logging Strategy

## 30.1 Overview

Logging SHALL support operational monitoring, auditing, debugging, and security investigations while protecting sensitive information.

---

## 30.2 Logging Principles

| Principle  | Requirement                                                     |
| ---------- | --------------------------------------------------------------- |
| Structured | Logs SHALL use structured formats.                              |
| Traceable  | Requests SHALL include correlation identifiers where available. |
| Secure     | Sensitive identity data SHALL never be logged.                  |
| Consistent | Log formats SHALL remain standardized.                          |

---

## 30.3 Required Log Events

| Event                     | Log Required |
| ------------------------- | ------------ |
| Registration              | Yes          |
| Successful Authentication | Yes          |
| Failed Authentication     | Yes          |
| Session Expiration        | Yes          |
| Logout                    | Yes          |
| Authorization Failure     | Yes          |
| Profile Update            | Yes          |
| Password Reset            | Yes          |

---

## 30.4 Log Severity Levels

| Level | Usage                           |
| ----- | ------------------------------- |
| DEBUG | Local diagnostics only          |
| INFO  | Expected operational events     |
| WARN  | Recoverable abnormal conditions |
| ERROR | Failed operations               |
| FATAL | Service-impacting failures      |

---

## 30.5 Logging Restrictions

The following SHALL NOT be logged:

- Passwords
- Authentication tokens
- Session identifiers
- Provider secrets
- Personally identifiable authentication artifacts

---

## 30.6 Logging Requirements

| ID          | Requirement                                                               |
| ----------- | ------------------------------------------------------------------------- |
| IAM-LOG-001 | Authentication events SHALL be logged.                                    |
| IAM-LOG-002 | Authorization denials SHALL be logged.                                    |
| IAM-LOG-003 | Logs SHALL exclude sensitive authentication data.                         |
| IAM-LOG-004 | Structured logging SHALL be used consistently.                            |
| IAM-LOG-005 | Correlation identifiers SHALL be preserved throughout request processing. |

---

# 31. Monitoring & Observability

## 31.1 Overview

The Identity & Access Management subsystem SHALL expose sufficient telemetry to support operational monitoring, incident response, capacity planning, security investigations, and continuous improvement.

Observability SHALL include:

- Metrics
- Structured Logs
- Distributed Tracing
- Health Checks
- Audit Events

---

## 31.2 Monitoring Objectives

| Objective    | Description                                 |
| ------------ | ------------------------------------------- |
| Availability | Detect authentication outages               |
| Performance  | Measure latency across IAM operations       |
| Reliability  | Detect failures and retries                 |
| Security     | Identify suspicious authentication behavior |
| Capacity     | Observe authentication traffic growth       |

---

## 31.3 Key Performance Indicators

| Metric                          | Target  |
| ------------------------------- | ------- |
| Authentication Success Rate     | ≥99.9%  |
| Authentication Failure Rate     | <0.1%   |
| Authorization Decision Latency  | <25 ms  |
| Session Validation Latency      | <100 ms |
| Profile Synchronization Latency | <100 ms |
| API Availability                | ≥99.9%  |

---

## 31.4 Operational Metrics

The following metrics SHALL be collected.

| Metric                      | Unit  |
| --------------------------- | ----- |
| Successful Logins           | Count |
| Failed Logins               | Count |
| Active Sessions             | Count |
| Session Refreshes           | Count |
| Session Expirations         | Count |
| Authorization Denials       | Count |
| Password Reset Requests     | Count |
| Profile Provisioning Events | Count |

---

## 31.5 Distributed Tracing

Every protected request SHOULD include:

- Correlation Identifier
- Request Identifier
- Authentication Context Identifier
- Service Identifier
- Processing Duration

Sensitive authentication artifacts SHALL NOT appear within trace payloads.

---

## 31.6 Health Checks

| Check                                | Requirement |
| ------------------------------------ | ----------- |
| Authentication Provider Connectivity | Required    |
| Database Connectivity                | Required    |
| Identity Synchronization             | Required    |
| Authorization Service                | Required    |

---

## 31.7 Alert Conditions

Alerts SHOULD be generated when:

- authentication failure rate exceeds threshold
- authorization denials spike unexpectedly
- session validation latency exceeds threshold
- profile provisioning failures occur
- authentication provider becomes unavailable

---

## 31.8 Observability Requirements

| ID          | Requirement                                                        |
| ----------- | ------------------------------------------------------------------ |
| IAM-OBS-001 | Authentication metrics SHALL be collected.                         |
| IAM-OBS-002 | Authorization metrics SHALL be collected.                          |
| IAM-OBS-003 | Health endpoints SHALL support operational monitoring.             |
| IAM-OBS-004 | Sensitive identity data SHALL never appear in telemetry.           |
| IAM-OBS-005 | Correlation identifiers SHALL propagate across service boundaries. |

---

# 32. Testing Strategy

## 32.1 Overview

Identity & Access Management SHALL be verified through a comprehensive testing strategy.

Testing SHALL validate:

- Functional correctness
- Security
- Reliability
- Performance
- Regression prevention

---

## 32.2 Testing Pyramid

```mermaid
graph TD

A[End-to-End Tests]

B[Integration Tests]

C[Unit Tests]

A --> B

B --> C
```

---

## 32.3 Unit Testing Scope

Unit tests SHALL verify:

- validation rules
- authorization logic
- identity mapping
- session transitions
- profile synchronization rules
- error handling

---

## 32.4 Integration Testing Scope

Integration tests SHALL verify:

- authentication provider integration
- database persistence
- Row Level Security behavior
- protected API contracts
- middleware execution order
- transaction boundaries

---

## 32.5 End-to-End Testing Scope

End-to-end testing SHALL verify:

- registration
- email verification workflow
- login
- logout
- password reset
- protected route access
- profile updates
- session expiration
- session restoration

---

## 32.6 Security Testing

Security testing SHALL include:

- unauthorized access attempts
- privilege escalation attempts
- cross-user resource access
- malformed authentication tokens
- expired sessions
- replay resistance where applicable

---

## 32.7 Performance Testing

Performance tests SHALL verify:

| Scenario           | Target                                            |
| ------------------ | ------------------------------------------------- |
| Login              | <300 ms (excluding external provider variability) |
| Session Validation | <100 ms                                           |
| Authorization      | <25 ms                                            |
| Profile Retrieval  | <100 ms                                           |

---

## 32.8 Regression Testing

Regression suites SHALL execute prior to release.

Authentication regressions SHALL block production deployment.

---

## 32.9 Testing Traceability Matrix

| Requirement Prefix | Test Coverage Required |
| ------------------ | ---------------------- |
| IAM-FR             | Yes                    |
| IAM-NFR            | Yes                    |
| IAM-SEC            | Yes                    |
| IAM-AUTH           | Yes                    |
| IAM-API            | Yes                    |
| IAM-DB             | Yes                    |

---

## 32.10 Testing Requirements

| ID           | Requirement                                              |
| ------------ | -------------------------------------------------------- |
| IAM-TEST-001 | All functional requirements SHALL be tested.             |
| IAM-TEST-002 | All security requirements SHALL be tested.               |
| IAM-TEST-003 | Automated regression tests SHALL execute before release. |
| IAM-TEST-004 | Critical defects SHALL block deployment.                 |
| IAM-TEST-005 | Test evidence SHALL be retained.                         |

---

# 33. Manual QA Checklist

## 33.1 Registration

| Test                         | Pass |
| ---------------------------- | ---- |
| Register with valid email    | ☐    |
| Reject duplicate email       | ☐    |
| Reject invalid email         | ☐    |
| Enforce password policy      | ☐    |
| Verification email generated | ☐    |

---

## 33.2 Authentication

| Test                      | Pass |
| ------------------------- | ---- |
| Successful login          | ☐    |
| Invalid password rejected | ☐    |
| Invalid email rejected    | ☐    |
| Session restored          | ☐    |
| Logout successful         | ☐    |

---

## 33.3 Authorization

| Test                                 | Pass |
| ------------------------------------ | ---- |
| Access own profile                   | ☐    |
| Access another user's profile denied | ☐    |
| Modify another user's data denied    | ☐    |
| Anonymous access denied              | ☐    |

---

## 33.4 Session Management

| Test                       | Pass |
| -------------------------- | ---- |
| Session refresh            | ☐    |
| Expired session rejected   | ☐    |
| Logout invalidates session | ☐    |
| Re-authentication required | ☐    |

---

## 33.5 Database Security

| Test                        | Pass |
| --------------------------- | ---- |
| Row Level Security enforced | ☐    |
| Cross-user SELECT denied    | ☐    |
| Cross-user UPDATE denied    | ☐    |
| Cross-user DELETE denied    | ☐    |

---

## 33.6 Accessibility

| Test                         | Pass |
| ---------------------------- | ---- |
| Keyboard navigation          | ☐    |
| Screen reader labels         | ☐    |
| Focus order                  | ☐    |
| Accessible validation errors | ☐    |

---

## 33.7 Logging & Monitoring

| Test                        | Pass |
| --------------------------- | ---- |
| Authentication logged       | ☐    |
| Authorization denial logged | ☐    |
| No secrets in logs          | ☐    |
| Correlation IDs present     | ☐    |

---

# 34. Acceptance Criteria

Packet 002 SHALL be considered complete only when all acceptance criteria have been satisfied.

## 34.1 Functional Acceptance

- User registration functions correctly.
- Authentication succeeds with valid credentials.
- Invalid authentication is rejected.
- Authorization prevents cross-user access.
- Session lifecycle behaves as specified.
- Profile provisioning is automatic and deterministic.

---

## 34.2 Security Acceptance

- Row Level Security is enabled.
- Authorization executes server-side.
- Anonymous access is denied.
- Secrets never appear in logs.
- Authentication data remains provider-managed.

---

## 34.3 Operational Acceptance

- Health checks report expected status.
- Structured logging is operational.
- Correlation identifiers propagate correctly.
- Monitoring dashboards expose required metrics. _(Deferred to the dedicated Observability packet per §9.4-M; not required for Packet 002 completion.)_

---

## 34.4 Quality Acceptance

- All automated tests pass.
- Manual QA checklist passes.
- Documentation is complete.
- Requirement traceability is verified.
- Architecture review approval obtained.

---

# 35. Rollback Strategy

## 35.1 Overview

Rollback procedures SHALL restore the platform to the last known stable state while preserving data integrity.

---

## 35.2 Rollback Triggers

Rollback MAY be initiated when:

- authentication failure rate exceeds acceptable thresholds
- authorization failures indicate regression
- identity synchronization corrupts data
- production stability is compromised
- security defects are identified

---

## 35.3 Rollback Scope

Rollback SHALL include, where applicable:

- application deployment
- database schema migration
- configuration changes
- middleware changes
- shared package versions

---

## 35.4 Rollback Requirements

| ID         | Requirement                                    |
| ---------- | ---------------------------------------------- |
| IAM-RB-001 | Rollback SHALL be documented.                  |
| IAM-RB-002 | Rollback SHALL preserve user identities.       |
| IAM-RB-003 | Rollback SHALL preserve audit integrity.       |
| IAM-RB-004 | Rollback SHALL not expose protected resources. |

---

# 36. Definition of Done

Packet 002 SHALL NOT be considered complete until every criterion below has been satisfied.

## 36.1 Engineering

- All documented requirements implemented.
- Architecture compliance verified.
- Shared packages updated.
- Database migration validated.
- Row Level Security verified.

---

## 36.2 Testing

- Unit tests complete.
- Integration tests complete.
- End-to-end tests complete.
- Security tests complete.
- Regression suite passes.

---

## 36.3 Documentation

- Engineering documentation approved.
- Traceability verified.
- ADR compliance verified.
- API contracts documented.
- QA evidence recorded.

---

## 36.4 Operational Readiness

- Monitoring configured.
- Logging verified.
- Health checks operational.
- Rollback procedure validated.

---

# 37. Claude AI Implementation Contract

## 37.1 Purpose

This contract defines the mandatory implementation constraints for AI-assisted development.

Any AI implementation SHALL conform to this specification without introducing undocumented architectural deviations.

---

## 37.2 Mandatory Requirements

Claude (or any implementation agent) SHALL:

1. Implement only the documented scope.
2. Preserve all approved architectural decisions.
3. Maintain provider abstraction.
4. Implement deterministic authorization.
5. Enforce Row Level Security.
6. Maintain immutable identity ownership.
7. Use shared contracts.
8. Preserve backward compatibility.
9. Avoid undocumented dependencies.
10. Produce implementation consistent with Packet 001.

---

## 37.3 Prohibited Actions

Implementation agents SHALL NOT:

- redesign architecture
- bypass authentication
- bypass authorization
- disable Row Level Security
- duplicate validation logic
- embed provider-specific logic within business services
- introduce undocumented third-party dependencies
- modify approved ADRs

---

## 37.4 Required Deliverables

Implementation SHALL include:

- source code
- migrations
- tests
- documentation updates
- implementation report

---

# 38. Claude Implementation Report Template

The implementation report SHALL accompany completion of Packet 002.

## 38.1 Metadata

| Field               | Value                        |
| ------------------- | ---------------------------- |
| Packet              | 002                          |
| Title               | Identity & Access Management |
| Version             |                              |
| Implementation Date |                              |
| Engineer / AI Agent |                              |

---

## 38.2 Summary

- Scope completed
- Deviations
- Assumptions
- Risks
- Outstanding work

---

## 38.3 Requirements Coverage

| Requirement | Status | Notes |
| ----------- | ------ | ----- |
| IAM-FR      |        |       |
| IAM-NFR     |        |       |
| IAM-SEC     |        |       |
| IAM-AUTH    |        |       |
| IAM-API     |        |       |
| IAM-DB      |        |       |

---

## 38.4 Test Evidence

| Test Suite  | Status | Reference |
| ----------- | ------ | --------- |
| Unit        |        |           |
| Integration |        |           |
| End-to-End  |        |           |
| Security    |        |           |
| Regression  |        |           |

---

## 38.5 Review Checklist

| Item                    | Complete |
| ----------------------- | -------- |
| Architecture Compliance | ☐        |
| ADR Compliance          | ☐        |
| Security Review         | ☐        |
| QA Approval             | ☐        |
| Documentation Updated   | ☐        |
| Rollback Validated      | ☐        |

---

# 39. Document Approval

| Role                         | Approval |
| ---------------------------- | -------- |
| Principal Software Architect | ☐        |
| Security Lead                | ☐        |
| Backend Lead                 | ☐        |
| Frontend Lead                | ☐        |
| Mobile Lead                  | ☐        |
| QA Lead                      | ☐        |
| Engineering Manager          | ☐        |

---

# Appendix A — Requirement Summary

| Category                    | Prefix      |
| --------------------------- | ----------- |
| Functional Requirements     | IAM-FR      |
| Non-Functional Requirements | IAM-NFR     |
| Authentication              | IAM-AUTH    |
| Authorization               | IAM-AUTHZ   |
| API                         | IAM-API     |
| Validation                  | IAM-VAL     |
| Middleware                  | IAM-MW      |
| Database                    | IAM-DB      |
| Security                    | IAM-SEC     |
| Logging                     | IAM-LOG     |
| Observability               | IAM-OBS     |
| Testing                     | IAM-TEST    |
| Rollback                    | IAM-RB      |
| Accessibility               | IAM-A11Y    |
| Web                         | IAM-WEB     |
| Mobile                      | IAM-MOB     |
| Session                     | IAM-SESSION |

---
