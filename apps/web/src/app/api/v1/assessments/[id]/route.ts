import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/assessments/{id} — fetch an owned assessment (for resume/review).
export const GET = withApi<undefined, { id: string }>(
  { auth: true },
  async ({ services, identity, params }) => {
    requireIdentity(identity);
    const assessment = await services.assessment.getById(params.id);
    return { data: { assessment } };
  },
);
