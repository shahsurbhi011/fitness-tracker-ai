import { withApi, requireIdentity } from '@/server/middleware/with-api';

// POST /api/v1/assessments/{id}/submit — validate, derive profile, version.
export const POST = withApi<undefined, { id: string }>(
  { auth: true },
  async ({ services, identity, params }) => {
    requireIdentity(identity);
    const result = await services.assessment.submit(params.id);
    return { data: result };
  },
);
