# 05_Authentication_Architecture.md

> **Project:** Fitness Tracker AI
>
> **Category:** Architecture Specification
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
> - 04_Database_Architecture.md

---

# 1. Objective

Define the authentication and authorization architecture for Fitness Tracker AI.

This specification establishes how users authenticate, how identities are managed, and how access is secured across web, mobile, APIs, and future administrative portals.

---

# 2. Design Principles

- Secure by default
- Passwordless-ready architecture
- Least-privilege authorization
- Single identity across all platforms
- Standards-based authentication
- Privacy-first user experience

---

# 3. Authentication Provider

**Primary Provider:** Supabase Authentication

Supported in Phase 1:

- Email & Password
- Google Sign-In
- Apple Sign-In (required for iOS release)

Planned:

- Passkeys (WebAuthn)
- Microsoft
- GitHub (developer accounts)
- Phone OTP

---

# 4. User Lifecycle

1. User signs up.
2. Email verification (except trusted OAuth providers).
3. Profile record is created.
4. User completes onboarding.
5. User completes Fitness Assessment.
6. Personalized dashboard is generated.

---

# 5. Authorization Model

## Roles

- User
- Admin
- Coach (future)
- Support (future)

Role-based access must be enforced in both APIs and Row Level Security (RLS).

---

# 6. Session Management

- Secure JWT sessions
- Automatic token refresh
- Logout from current device
- Logout from all devices (future)

---

# 7. Password Policy

- Minimum 12 characters
- Strong password guidance
- Password reset via email
- Never store passwords in application tables

---

# 8. Security Controls

- Email verification
- Rate limiting
- CSRF protection where applicable
- Secure cookies (web)
- HTTPS only
- Environment secrets only on the server
- Audit authentication events

---

# 9. User Profile Flow

Authentication creates identity only.

Application profile stores:

- Display name
- Age
- Gender
- Height
- Weight
- Goals
- Preferences

Authentication data and profile data remain separate.

---

# 10. Row Level Security

Every authenticated user may:

- Read their own records
- Update their own records
- Delete only where business rules allow

Users must never access another user's data.

---

# 11. Error Handling

Support clear user-facing messages for:

- Invalid credentials
- Email already exists
- Weak password
- Expired reset link
- Unverified email
- OAuth cancellation
- Network failures

---

# 12. Future Expansion

- Multi-factor authentication
- Passkeys
- Device management
- Trusted devices
- Organization accounts

---

# 13. Deliverables

Claude Code should generate:

- Supabase Auth configuration
- Authentication screens
- OAuth integration
- Protected routes
- Session handling
- Role middleware
- RLS-ready user model

---

# Acceptance Criteria

Authentication must support secure onboarding for Web and Mobile while remaining extensible for future providers and roles.

---

## Revision History

| Version | Notes                                             |
| ------- | ------------------------------------------------- |
| 1.0.0   | Initial Authentication Architecture Specification |
