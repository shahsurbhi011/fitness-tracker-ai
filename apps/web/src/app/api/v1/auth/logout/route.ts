import { withApi } from '@/server/middleware/with-api';

// POST /api/v1/auth/logout — terminate the active session and clear cookies.
// Not gated on a valid session so it always clears local state safely.
export const POST = withApi({}, async ({ services }) => {
  await services.authentication.logout();
  return { data: {} };
});
