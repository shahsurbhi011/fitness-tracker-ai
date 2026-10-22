import { withApi, requireIdentity } from '@/server/middleware/with-api';

// POST /api/v1/workouts/sessions/{id}/complete?status=completed|skipped
// Marks a scheduled session complete (default) or skipped.
export const POST = withApi<undefined, { id: string }>(
  { auth: true },
  async ({ services, identity, params, request }) => {
    requireIdentity(identity);
    const statusRaw = new URL(request.url).searchParams.get('status');
    const status = statusRaw === 'skipped' ? 'skipped' : 'completed';
    const result = await services.workout.completeSession(params.id, status);
    return { data: result };
  },
);
