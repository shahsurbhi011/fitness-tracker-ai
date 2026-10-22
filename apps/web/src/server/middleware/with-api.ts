import { NextResponse, type NextRequest } from 'next/server';
import type { ApiMeta } from '@fitness/types';
import { createRequestClient } from '../supabase/client';
import { buildServices, type Services } from '../services';
import type { AuthIdentity } from '../providers/auth-provider';
import { ApiException, errors } from '../http/errors';
import { jsonError, jsonOk } from '../http/responses';
import { enforceRateLimit } from './rate-limit';
import { logEvent } from './logger';

/** Structural validator (satisfied by Zod schemas) — avoids a direct zod dep. */
interface Validator<T> {
  safeParse(
    input: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: Array<{ message: string }> } };
}

interface RateLimitRule {
  name: string;
  limit: number;
  windowMs: number;
  byEmail?: boolean;
}

interface WithApiOptions<TBody> {
  /** Require a validated session before the handler runs. */
  auth?: boolean;
  /** Validate and parse the JSON body against this schema. */
  bodySchema?: Validator<TBody>;
  /** Apply rate limiting (unauthenticated, abuse-prone endpoints). */
  rateLimit?: RateLimitRule;
}

interface HandlerResult {
  data?: unknown;
  status?: number;
}

interface HandlerArgs<TBody, TParams> {
  request: NextRequest;
  services: Services;
  identity: AuthIdentity | null;
  body: TBody;
  params: TParams;
  requestId: string;
}

/** Narrow a possibly-null identity to a guaranteed one (defensive in handlers). */
export function requireIdentity(identity: AuthIdentity | null): AuthIdentity {
  if (!identity) throw errors.unauthorized();
  return identity;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0];
    if (first) return first.trim();
  }
  return request.headers.get('x-real-ip') ?? 'unknown';
}

/**
 * Composes the cross-cutting middleware chain around a route handler in the
 * order defined by Packet 002 §22.2: correlation → logging → validation →
 * rate limiting → authentication → handler, with a terminal error handler that
 * renders the standard envelope and never leaks internals.
 */
export function withApi<TBody = undefined, TParams = Record<string, never>>(
  options: WithApiOptions<TBody>,
  handler: (args: HandlerArgs<TBody, TParams>) => Promise<HandlerResult>,
): (request: NextRequest, context: { params: Promise<TParams> }) => Promise<NextResponse> {
  return async (request, context) => {
    const requestId = request.headers.get('x-correlation-id') ?? globalThis.crypto.randomUUID();
    const meta: ApiMeta = { requestId, timestamp: new Date().toISOString() };
    const method = request.method;
    const path = new URL(request.url).pathname;
    const startedAt = Date.now();

    try {
      logEvent('info', { event: 'request.start', requestId, method, path });

      const client = await createRequestClient(request);
      const services = buildServices(client);

      let body = undefined as TBody;
      if (options.bodySchema) {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          throw errors.validation('Request body must be valid JSON.');
        }
        const result = options.bodySchema.safeParse(json);
        if (!result.success) {
          const first = result.error.issues[0];
          throw errors.validation(first ? first.message : 'Request validation failed.');
        }
        body = result.data;
      }

      if (options.rateLimit) {
        const { name, limit, windowMs, byEmail } = options.rateLimit;
        enforceRateLimit(`${name}:ip:${clientIp(request)}`, limit, windowMs);
        if (byEmail) {
          const email = (body as { email?: string } | undefined)?.email;
          if (email) enforceRateLimit(`${name}:email:${email}`, limit, windowMs);
        }
      }

      let identity: AuthIdentity | null = null;
      if (options.auth) {
        identity = await services.session.identity();
        if (!identity) throw errors.unauthorized();
      }

      const params = await context.params;
      const result = await handler({ request, services, identity, body, params, requestId });
      logEvent('info', {
        event: 'request.success',
        requestId,
        method,
        path,
        durationMs: Date.now() - startedAt,
      });
      return jsonOk(result.data ?? {}, meta, result.status ?? 200);
    } catch (caught) {
      const apiError = caught instanceof ApiException ? caught : errors.internal();
      logEvent(apiError.status >= 500 ? 'error' : 'warn', {
        event: 'request.error',
        requestId,
        method,
        path,
        code: apiError.code,
        status: apiError.status,
        durationMs: Date.now() - startedAt,
        ...(apiError.status >= 500 && caught instanceof Error ? { detail: caught.message } : {}),
      });
      return jsonError(apiError, meta);
    }
  };
}
