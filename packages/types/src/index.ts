/**
 * Shared API contract types.
 *
 * Mirrors the standard response envelope defined in
 * docs/architecture/06_API_Architecture.md (§5 Standard Response Format and
 * §10 Error Codes). These types are the single source of truth for the shape
 * of every API response across web and mobile.
 */

/** Standard error codes returned by the API (06_API_Architecture.md §10). */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

/** Optional metadata envelope (pagination, request context, etc.). */
export type ApiMeta = Record<string, unknown>;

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
}

/** Discriminated union of every possible API response. */
export type ApiResponse<TData> = ApiSuccess<TData> | ApiError;

/** Payload returned by the health endpoint (GET /api/v1/health). */
export interface HealthStatus {
  status: 'ok';
  version: string;
}
