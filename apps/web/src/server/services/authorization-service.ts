import type { AuthIdentity } from '../providers/auth-provider';
import { errors } from '../http/errors';

/**
 * Server-side authorization (Packet 002 §14). Phase 2 implements the USER role
 * with self-ownership only: an identity may act on a resource only when it owns
 * it. Decisions are deterministic and never derived from client state.
 * Complements — does not replace — database Row Level Security.
 */
export interface AuthorizationService {
  /** Throw FORBIDDEN unless the identity owns the resource. */
  assertOwnership(identity: AuthIdentity, resourceOwnerAuthUserId: string): void;
}

export function createAuthorizationService(): AuthorizationService {
  return {
    assertOwnership(identity, resourceOwnerAuthUserId) {
      if (identity.id !== resourceOwnerAuthUserId) {
        throw errors.forbidden();
      }
    },
  };
}
