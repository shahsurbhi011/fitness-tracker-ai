import type { User } from '@supabase/supabase-js';
import { errors } from '../http/errors';
import { getAppBaseUrl } from '../env';
import type { RequestClient } from '../supabase/client';
import type {
  AuthIdentity,
  AuthProvider,
  EmailPasswordCredentials,
  SignUpProfile,
} from './auth-provider';

function toIdentity(user: User): AuthIdentity {
  return {
    id: user.id,
    email: user.email ?? '',
    emailVerified: Boolean(user.email_confirmed_at),
  };
}

/**
 * Supabase implementation of the AuthProvider contract. The only adapter for
 * Phase 2; additional providers may be added without changing business logic.
 */
export function createSupabaseAuthProvider(client: RequestClient): AuthProvider {
  const baseUrl = getAppBaseUrl();

  return {
    async signUp(
      { email, password }: EmailPasswordCredentials,
      profile?: SignUpProfile,
    ): Promise<AuthIdentity> {
      const metadata: Record<string, string> = {};
      if (profile?.displayName) metadata.display_name = profile.displayName;
      if (profile?.avatarUrl) metadata.avatar_url = profile.avatarUrl;

      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${baseUrl}/auth/callback`, data: metadata },
      });

      if (error) {
        if (error.status === 422 || /already|registered|exists/i.test(error.message)) {
          throw errors.conflict('An account with this email already exists.');
        }
        throw errors.internal('Unable to complete registration.');
      }
      // When email confirmations are enabled, Supabase returns a user with no
      // identities for an address that is already registered (enumeration-safe
      // at the provider). Treat that as a conflict per US-001.
      if (!data.user || (data.user.identities?.length ?? 0) === 0) {
        throw errors.conflict('An account with this email already exists.');
      }
      return toIdentity(data.user);
    },

    async signIn({ email, password }: EmailPasswordCredentials): Promise<AuthIdentity> {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw errors.unauthorized('Invalid email or password.');
      }
      return toIdentity(data.user);
    },

    async signOut(): Promise<void> {
      await client.auth.signOut();
    },

    async getIdentity(): Promise<AuthIdentity | null> {
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) {
        return null;
      }
      return toIdentity(data.user);
    },

    async refresh(): Promise<AuthIdentity | null> {
      const { data, error } = await client.auth.refreshSession();
      if (error || !data.user) {
        return null;
      }
      return toIdentity(data.user);
    },

    async requestPasswordReset(email: string): Promise<void> {
      // Errors are intentionally swallowed so the response never reveals whether
      // the address is registered (Packet 002 §27).
      await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${baseUrl}/auth/reset-password`,
      });
    },
  };
}
