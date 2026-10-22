import type { Profile } from '@fitness/types';
import type { AuthIdentity, AuthProvider } from '../providers/auth-provider';
import type { IdentityService } from './identity-service';

export interface SessionView {
  identity: AuthIdentity;
  profile: Profile;
}

/**
 * Session lifecycle (Packet 002 §15). Validates and refreshes the current
 * session via the provider; returns null when there is no valid session so
 * callers can respond with the appropriate status.
 */
export interface SessionService {
  /** Validated current identity (no profile sync) — used by the auth middleware. */
  identity(): Promise<AuthIdentity | null>;
  current(): Promise<SessionView | null>;
  refresh(): Promise<SessionView | null>;
}

export function createSessionService(
  provider: AuthProvider,
  identity: IdentityService,
): SessionService {
  const resolve = async (authIdentity: AuthIdentity | null): Promise<SessionView | null> => {
    if (!authIdentity) return null;
    const profile = await identity.syncProfile(authIdentity);
    return { identity: authIdentity, profile };
  };

  return {
    async identity() {
      return provider.getIdentity();
    },
    async current() {
      return resolve(await provider.getIdentity());
    },
    async refresh() {
      return resolve(await provider.refresh());
    },
  };
}
