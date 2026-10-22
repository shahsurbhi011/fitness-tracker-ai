import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/workouts/plan/latest — current plan + resolved latest version.
export const GET = withApi({ auth: true }, async ({ services, identity }) => {
  requireIdentity(identity);
  const result = await services.workout.getLatest();
  return { data: result };
});
