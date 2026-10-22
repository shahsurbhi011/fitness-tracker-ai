import { exerciseListQuerySchema } from '@fitness/validation';
import { errors } from '@/server/http/errors';
import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/exercises?muscle=&equipment=&pattern=&limit=&cursor= — catalog browse.
export const GET = withApi({ auth: true }, async ({ services, identity, request }) => {
  requireIdentity(identity);

  const raw = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = exerciseListQuerySchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw errors.validation(first ? first.message : 'Invalid query parameters.');
  }

  const result = await services.workout.listExercises(parsed.data);
  return { data: result };
});
