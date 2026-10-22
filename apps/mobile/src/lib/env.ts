/** Expo public environment (inlined at build via EXPO_PUBLIC_* vars). */
export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }
  return { url, anonKey };
}

/**
 * Base URL of the deployed application API (Packet 002 ADR-002). On a device or
 * emulator this must be reachable (e.g. the host LAN IP), configured via
 * EXPO_PUBLIC_API_BASE_URL. Defaults to localhost for the iOS simulator.
 */
export function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000';
}
