import { registerSchema, type RegisterInput } from '@fitness/validation';
import { withApi } from '@/server/middleware/with-api';

// POST /api/v1/auth/register — create a new account (email/password).
export const POST = withApi<RegisterInput>(
  {
    bodySchema: registerSchema,
    rateLimit: { name: 'register', limit: 5, windowMs: 60_000, byEmail: true },
  },
  async ({ services, body }) => {
    const { identity } = await services.authentication.register(body);
    return {
      status: 201,
      data: {
        userId: identity.id,
        email: identity.email,
        emailVerified: identity.emailVerified,
        verificationRequired: !identity.emailVerified,
      },
    };
  },
);
