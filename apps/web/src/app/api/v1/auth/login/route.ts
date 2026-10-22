import { loginSchema, type LoginInput } from '@fitness/validation';
import { withApi } from '@/server/middleware/with-api';

// POST /api/v1/auth/login — authenticate and establish a session (cookies on web).
export const POST = withApi<LoginInput>(
  {
    bodySchema: loginSchema,
    rateLimit: { name: 'login', limit: 5, windowMs: 60_000, byEmail: true },
  },
  async ({ services, body }) => {
    const { identity, profile } = await services.authentication.login(body);
    return { data: { profile, emailVerified: identity.emailVerified } };
  },
);
