import { passwordResetSchema, type PasswordResetInput } from '@fitness/validation';
import { withApi } from '@/server/middleware/with-api';

// POST /api/v1/auth/password/reset — initiate a password reset.
// Always responds success to avoid revealing whether the address exists.
export const POST = withApi<PasswordResetInput>(
  {
    bodySchema: passwordResetSchema,
    rateLimit: { name: 'password-reset', limit: 5, windowMs: 60_000, byEmail: true },
  },
  async ({ services, body }) => {
    await services.authentication.requestPasswordReset(body);
    return {
      data: { message: 'If an account exists for this email, a reset link has been sent.' },
    };
  },
);
