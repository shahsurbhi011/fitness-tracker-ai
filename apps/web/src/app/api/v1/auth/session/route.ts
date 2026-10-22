import { withApi, requireIdentity } from '@/server/middleware/with-api';
import { errors } from '@/server/http/errors';

// GET /api/v1/auth/session — return the current authenticated session view.
export const GET = withApi({ auth: true }, async ({ services, identity }) => {
  requireIdentity(identity);
  const view = await services.session.current();
  if (!view) {
    throw errors.sessionExpired();
  }
  return { data: { profile: view.profile, emailVerified: view.identity.emailVerified } };
});
