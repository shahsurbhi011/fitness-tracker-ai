import { withApi, requireIdentity } from '@/server/middleware/with-api';

// POST /api/v1/assessments — create or resume the caller's draft assessment.
export const POST = withApi({ auth: true }, async ({ services, identity }) => {
  requireIdentity(identity);
  const assessment = await services.assessment.startOrResume();
  return { data: { assessment } };
});
