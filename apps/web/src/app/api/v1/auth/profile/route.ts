import { profileUpdateSchema, type ProfileUpdateInput } from '@fitness/validation';
import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/auth/profile — retrieve the authenticated user's profile.
export const GET = withApi({ auth: true }, async ({ services, identity }) => {
  const profile = await services.profile.getOwn(requireIdentity(identity));
  return { data: { profile } };
});

// PATCH /api/v1/auth/profile — update the authenticated user's profile.
export const PATCH = withApi<ProfileUpdateInput>(
  { auth: true, bodySchema: profileUpdateSchema },
  async ({ services, identity, body }) => {
    const profile = await services.profile.updateOwn(requireIdentity(identity), body);
    return { data: { profile } };
  },
);
