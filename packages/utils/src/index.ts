import type { ApiError, ApiErrorCode, ApiMeta, ApiSuccess } from '@fitness/types';

/**
 * Builders for the standard API response envelope
 * (docs/architecture/06_API_Architecture.md §5).
 *
 * Route handlers use these to guarantee every response has a consistent shape.
 */

/** Build a successful API response envelope. */
export function success<TData>(data: TData, meta: ApiMeta = {}): ApiSuccess<TData> {
  return { success: true, data, meta };
}

/** Build a failed API response envelope. */
export function failure(code: ApiErrorCode, message: string, meta: ApiMeta = {}): ApiError {
  return { success: false, error: { code, message }, meta };
}
