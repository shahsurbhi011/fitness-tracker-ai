import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/workouts/plan/{id} — an owned plan aggregate (RLS-scoped).
export const GET = withApi<undefined, { id: string }>(
  { auth: true },
  async ({ services, identity, params }) => {
    requireIdentity(identity);
    const result = await services.workout.getPlanById(params.id);
    return { data: result };
  },
);
