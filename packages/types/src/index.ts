/**
 * Shared API contract types.
 *
 * Mirrors the standard response envelope defined in
 * docs/architecture/06_API_Architecture.md (§5 Standard Response Format and
 * §10 Error Codes). These types are the single source of truth for the shape
 * of every API response across web and mobile.
 */

export type { Database, Json } from './database';
export type * from './assessment';
export type * from './workout';

/**
 * Standard error codes returned by the API (06_API_Architecture.md §10).
 * Extended by Packet 002 with the additive `SESSION_EXPIRED` value (§9.4-I).
 */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'SESSION_EXPIRED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

/**
 * Metadata envelope. `requestId` and `timestamp` are populated for requests
 * processed through the correlation middleware (Packet 002 §9.4-H); both remain
 * optional so existing endpoints (e.g. health) may return an empty `meta`.
 */
export interface ApiMeta {
  requestId?: string;
  timestamp?: string;
  [key: string]: unknown;
}

/** Successful API response. */
export interface ApiSuccess<TData> {
  success: true;
  data: TData;
  meta: ApiMeta;
}

/** Failed API response. */
export interface ApiError {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
  };
  meta: ApiMeta;
}

/** Discriminated union of every possible API response. */
export type ApiResponse<TData> = ApiSuccess<TData> | ApiError;

/** Payload returned by the health endpoint (GET /api/v1/health). */
export interface HealthStatus {
  status: 'ok';
  version: string;
}

// --- Identity & Access Management (Packet 002) ------------------------------

/**
 * Application profile domain model (camelCase) — the contract shared across
 * web, mobile, and the API. Mirrors the `profiles` table defined in
 * supabase/migrations/0001_create_profiles.sql. Identity/credentials remain
 * owned by Supabase Auth (auth.users); this is application-owned data only.
 */
export interface Profile {
  id: string;
  authUserId: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}
