import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@fitness/types';
import { getSupabaseEnv } from '../env';

/**
 * Schema-typed Supabase client used across the IAM backend. Repositories,
 * providers, and services depend on this type, not on the SDK directly
 * (ADR-005 / Packet 002 §13.1).
 */
export type RequestClient = SupabaseClient<Database>;

/**
 * Request-scoped Supabase client (Packet 002 §9.4-F).
 *
 * - Web requests persist the session in httpOnly cookies via @supabase/ssr.
 * - Mobile requests present `Authorization: Bearer <token>`; the token is
 *   attached and validated server-side. Bearer requests do not write cookies.
 *
 * NOTE: the `as unknown as RequestClient` casts bridge a generic-arity skew
 * between @supabase/ssr and @supabase/supabase-js. The runtime object is a real
 * SupabaseClient; the cast only reconciles the static types and is intentionally
 * isolated to this single SDK-boundary module.
 */
export async function createRequestClient(request: Request): Promise<RequestClient> {
  const { url, anonKey } = getSupabaseEnv();

  const authorization = request.headers.get('authorization');
  const bearerToken =
    authorization && authorization.toLowerCase().startsWith('bearer ')
      ? authorization.slice(7).trim()
      : null;

  if (bearerToken) {
    return createServerClient<Database>(url, anonKey, {
      cookies: { getAll: () => [], setAll: () => {} },
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
    }) as unknown as RequestClient;
  }

  const cookieStore = await cookies();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) => {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  }) as unknown as RequestClient;
}
