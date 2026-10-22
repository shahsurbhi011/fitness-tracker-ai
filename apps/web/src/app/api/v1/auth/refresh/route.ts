import { withApi } from '@/server/middleware/with-api';
import { errors } from '@/server/http/errors';

// POST /api/v1/auth/refresh — refresh the session from the refresh token.
// Not gated on access-token validity (the access token may have expired).
export const POST = withApi({}, async ({ services }) => {
  const view = await services.session.refresh();
  if (!view) {
    throw errors.sessionExpired();
  }
  return { data: { profile: view.profile, emailVerified: view.identity.emailVerified } };
});
