import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@fitness/config';
import { withApi, requireIdentity } from '@/server/middleware/with-api';

// GET /api/v1/assessments/history?limit=&cursor= — paginated version history.
export const GET = withApi({ auth: true }, async ({ services, identity, request }) => {
  requireIdentity(identity);

  const params = new URL(request.url).searchParams;
  const limitRaw = Number(params.get('limit'));
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.min(Math.floor(limitRaw), MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;
  const cursorRaw = params.get('cursor');
  const cursor =
    cursorRaw !== null && Number.isFinite(Number(cursorRaw)) ? Math.floor(Number(cursorRaw)) : null;

  const page = await services.assessment.getHistory(limit, cursor);
  return { data: page };
});
