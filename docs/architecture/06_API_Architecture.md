# 06_API_Architecture.md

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
> - 02_System_Architecture.md
> - 04_Database_Architecture.md
> - 05_Authentication_Architecture.md

---

# 1. Objective

Define the API architecture, standards, and conventions for all backend services.

The API specification is the contract between the frontend, mobile app, AI services, and backend.

---

# 2. Architecture Principles

- API-first development
- Consistent request/response structure
- Versioned APIs
- Secure by default
- Stateless endpoints
- Validation on every request

---

# 3. API Style

- REST for application APIs
- JSON payloads
- HTTPS only
- UTF-8 encoding
- ISO-8601 timestamps

Base path:

```
/api/v1
```

---

# 4. Resource Domains

- Authentication
- Users
- Profiles
- Fitness Assessment
- Workout Plans
- Nutrition Plans
- Progress
- Habits
- AI
- Notifications
- Admin

---

# 5. Standard Response Format

Success

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message"
  }
}
```

---

# 6. Authentication

- Bearer JWT tokens
- OAuth support
- Public endpoints only where required
- Protected endpoints require authenticated users

---

# 7. Validation

Use shared Zod schemas.

Validation must exist:

- Client
- API
- Database constraints

---

# 8. Pagination

Offset or cursor pagination where appropriate.

Default page size:

- 20 records

Maximum page size:

- 100 records

---

# 9. Rate Limiting

Apply rate limits to:

- Authentication
- AI endpoints
- Public APIs

Return HTTP 429 when exceeded.

---

# 10. Error Codes

Standardize:

- VALIDATION_ERROR
- UNAUTHORIZED
- FORBIDDEN
- NOT_FOUND
- CONFLICT
- RATE_LIMITED
- INTERNAL_ERROR

---

# 11. API Versioning

Current:

```
v1
```

Future breaking changes require:

```
v2
```

No breaking changes within the same version.

---

# 12. Logging

Capture:

- Request ID
- User ID (when available)
- Duration
- Status code
- Errors

Never log secrets or passwords.

---

# 13. Deliverables

Claude Code should generate:

- API route structure
- Shared response utilities
- Validation middleware
- Error middleware
- Authentication middleware
- API documentation

---

# Acceptance Criteria

All future APIs follow this specification without introducing custom response formats or inconsistent conventions.

---

## Revision History

| Version | Notes                                  |
| ------- | -------------------------------------- |
| 1.0.0   | Initial API Architecture Specification |
