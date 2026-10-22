import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

/**
 * Route protection (Packet 002 §25.4). Refreshes the Supabase session cookie and
 * guards routes server-side: unauthenticated users are redirected away from
 * protected routes; authenticated users are redirected away from auth routes.
 * Authorization remains server-authoritative (never client state).
 */
const AUTH_ROUTES = ['/login', '/register', '/reset-password'];
const PROTECTED_ROUTES = ['/dashboard', '/profile', '/settings', '/assessment', '/workouts'];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // If Supabase is not configured, do not block routing.
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthRoute = AUTH_ROUTES.some((p) => path === p || path.startsWith(`${p}/`));
  const isProtectedRoute = PROTECTED_ROUTES.some((p) => path === p || path.startsWith(`${p}/`));

  if (!user && isProtectedRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  // Run on application routes only (skip static assets and API routes).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
