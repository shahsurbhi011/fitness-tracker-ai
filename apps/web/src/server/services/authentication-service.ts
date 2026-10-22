import type { Profile } from '@fitness/types';
import type { LoginInput, PasswordResetInput, RegisterInput } from '@fitness/validation';
import type { AuthIdentity, AuthProvider } from '../providers/auth-provider';
import type { IdentityService } from './identity-service';

/**
 * Coordinates the authentication flow (Packet 002 §13). Delegates credential
 * handling to the provider abstraction and profile sync to the identity service.
 */
export interface AuthenticationService {
  register(input: RegisterInput): Promise<{ identity: AuthIdentity }>;
  login(input: LoginInput): Promise<{ identity: AuthIdentity; profile: Profile }>;
  logout(): Promise<void>;
  requestPasswordReset(input: PasswordResetInput): Promise<void>;
}

export function createAuthenticationService(
  provider: AuthProvider,
  identity: IdentityService,
): AuthenticationService {
  return {
    async register(input) {
      const created = await provider.signUp(
        { email: input.email, password: input.password },
        { displayName: input.displayName, avatarUrl: input.avatarUrl },
      );
      return { identity: created };
    },

    async login(input) {
      const authenticated = await provider.signIn({
        email: input.email,
        password: input.password,
      });
      const profile = await identity.syncProfile(authenticated);
      return { identity: authenticated, profile };
    },

    async logout() {
      await provider.signOut();
    },

    async requestPasswordReset(input) {
      await provider.requestPasswordReset(input.email);
    },
  };
}
