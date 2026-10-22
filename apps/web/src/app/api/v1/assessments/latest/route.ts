import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/assessments/latest — latest submitted assessment + profile.
export const GET = withApi({ auth: true }, async ({ services, identity }) => {
  requireIdentity(identity);
  const result = await services.assessment.getLatest();
  return { data: result };
});
