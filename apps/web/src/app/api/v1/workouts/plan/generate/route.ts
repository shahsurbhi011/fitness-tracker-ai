import { withApi, requireIdentity } from '@/server/middleware/with-api';

// POST /api/v1/workouts/plan/generate — deterministic generation → new version.
export const POST = withApi({ auth: true }, async ({ services, identity }) => {
  requireIdentity(identity);
  const result = await services.workout.generate();
  return { data: result, status: 201 };
});
