import type { Profile } from '@fitness/types';
import type { AuthIdentity } from '../providers/auth-provider';
import type { ProfilePatch, ProfileRepository } from '../repositories/profile-repository';
import type { AuthorizationService } from './authorization-service';
import { errors } from '../http/errors';

/**
 * Application profile management (Packet 002 §11.6). Ownership is enforced both
 * here (defense in depth) and by Row Level Security at the database.
 */
export interface ProfileService {
  getOwn(identity: AuthIdentity): Promise<Profile>;
  updateOwn(identity: AuthIdentity, patch: ProfilePatch): Promise<Profile>;
}

export function createProfileService(
  repository: ProfileRepository,
  authorization: AuthorizationService,
): ProfileService {
  return {
    async getOwn(identity) {
      const profile = await repository.findByAuthUserId(identity.id);
      if (!profile) throw errors.notFound('Profile not found.');
      authorization.assertOwnership(identity, profile.authUserId);
      return profile;
    },

    async updateOwn(identity, patch) {
      const updated = await repository.updateByAuthUserId(identity.id, patch);
      if (!updated) throw errors.notFound('Profile not found.');
      authorization.assertOwnership(identity, updated.authUserId);
      return updated;
    },
  };
}
