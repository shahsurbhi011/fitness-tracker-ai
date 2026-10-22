import { errors } from '@/server/http/errors';
import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/workouts/sessions?week= — sessions for the current plan/week.
export const GET = withApi({ auth: true }, async ({ services, identity, request }) => {
  requireIdentity(identity);

  const weekRaw = new URL(request.url).searchParams.get('week');
  const week = Number(weekRaw);
  if (weekRaw === null || !Number.isInteger(week) || week < 0) {
    throw errors.validation('Query parameter "week" must be a non-negative integer.');
  }

  const result = await services.workout.getSessions(week);
  return { data: result };
});
