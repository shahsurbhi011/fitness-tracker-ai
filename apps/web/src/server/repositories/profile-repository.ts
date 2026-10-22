import type { Database, Profile } from '@fitness/types';
import { errors } from '../http/errors';
import type { RequestClient } from '../supabase/client';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

/** Fields a user may patch on their own profile. */
export interface ProfilePatch {
  displayName?: string;
  avatarUrl?: string;
  onboardingCompleted?: boolean;
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    onboardingCompleted: row.onboarding_completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

/**
 * Persistence for `profiles`. Uses the request-scoped (RLS-enforced) Supabase
 * client, so every query is constrained to the authenticated owner's rows.
 * Contains no business logic (Packet 002 §21.6).
 */
export interface ProfileRepository {
  findByAuthUserId(authUserId: string): Promise<Profile | null>;
  create(input: { authUserId: string; email: string }): Promise<Profile>;
  updateByAuthUserId(authUserId: string, patch: ProfilePatch): Promise<Profile | null>;
}

export function createProfileRepository(client: RequestClient): ProfileRepository {
  return {
    async findByAuthUserId(authUserId) {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('auth_user_id', authUserId)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw errors.internal('Unable to load profile.');
      return data ? toProfile(data) : null;
    },

    async create({ authUserId, email }) {
      const { data, error } = await client
        .from('profiles')
        .insert({ auth_user_id: authUserId, email })
        .select('*')
        .single();
      if (error || !data) throw errors.internal('Unable to provision profile.');
      return toProfile(data);
    },

    async updateByAuthUserId(authUserId, patch) {
      const update: Database['public']['Tables']['profiles']['Update'] = {};
      if (patch.displayName !== undefined) update.display_name = patch.displayName;
      if (patch.avatarUrl !== undefined) update.avatar_url = patch.avatarUrl;
      if (patch.onboardingCompleted !== undefined) {
        update.onboarding_completed = patch.onboardingCompleted;
      }

      const { data, error } = await client
        .from('profiles')
        .update(update)
        .eq('auth_user_id', authUserId)
        .is('deleted_at', null)
        .select('*')
        .maybeSingle();
      if (error) throw errors.internal('Unable to update profile.');
      return data ? toProfile(data) : null;
    },
  };
}
