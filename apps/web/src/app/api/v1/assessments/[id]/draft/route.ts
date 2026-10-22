import { assessmentDraftRequestSchema, type AssessmentDraftRequest } from '@fitness/validation';
import { withApi, requireIdentity } from '@/server/middleware/with-api';

// PATCH /api/v1/assessments/{id}/draft — merge partial answers into the draft.
export const PATCH = withApi<AssessmentDraftRequest, { id: string }>(
  { auth: true, bodySchema: assessmentDraftRequestSchema },
  async ({ services, identity, params, body }) => {
    requireIdentity(identity);
    const assessment = await services.assessment.saveDraft(params.id, body.answers);
    return { data: { assessment } };
  },
);
