import type { ApiErrorCode } from '@fitness/types';

/**
 * Application error carrying an API error code and HTTP status. Services and
 * providers throw these; the error-handler middleware renders them as the
 * standard error envelope (Packet 002 §29). Messages are user-safe and never
 * leak implementation details.
 */
export class ApiException extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiException';
  }
}

export const errors = {
  validation: (message = 'Request validation failed.') =>
    new ApiException('VALIDATION_ERROR', 400, message),
  unauthorized: (message = 'Authentication required.') =>
    new ApiException('UNAUTHORIZED', 401, message),
  sessionExpired: (message = 'Session has expired.') =>
    new ApiException('SESSION_EXPIRED', 401, message),
  forbidden: (message = 'You do not have access to this resource.') =>
    new ApiException('FORBIDDEN', 403, message),
  notFound: (message = 'Resource not found.') => new ApiException('NOT_FOUND', 404, message),
  conflict: (message = 'Resource already exists.') => new ApiException('CONFLICT', 409, message),
  rateLimited: (message = 'Too many requests.') => new ApiException('RATE_LIMITED', 429, message),
  internal: (message = 'An unexpected error occurred.') =>
    new ApiException('INTERNAL_ERROR', 500, message),
};
