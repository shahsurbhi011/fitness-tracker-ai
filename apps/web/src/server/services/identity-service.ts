import type { Profile } from '@fitness/types';
import type { AuthIdentity } from '../providers/auth-provider';
import type { ProfileRepository } from '../repositories/profile-repository';

/**
 * Synchronizes the provider identity with the application profile
 * (Packet 002 §13.3, IAM-FR-016/019). Idempotent: the database trigger normally
 * provisions the profile at sign-up; this guarantees one exists and returns it.
 */
export interface IdentityService {
  syncProfile(identity: AuthIdentity): Promise<Profile>;
}

export function createIdentityService(repository: ProfileRepository): IdentityService {
  return {
    async syncProfile(identity) {
      const existing = await repository.findByAuthUserId(identity.id);
      if (existing) {
        return existing;
      }
      return repository.create({ authUserId: identity.id, email: identity.email });
    },
  };
}
