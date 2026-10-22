/**
 * Provider-agnostic authentication contract (Packet 002 §5.2, §13.1; ADR-005
 * principle of provider abstraction). Business logic depends on this interface,
 * never on a vendor SDK. Phase 2 supports email/password only; OAuth, MFA, and
 * passkeys are explicitly out of scope (Packet 002 §6).
 */

/** Provider-agnostic authenticated identity. */
export interface AuthIdentity {
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface EmailPasswordCredentials {
  email: string;
  password: string;
}

/** Optional profile attributes captured at sign-up. */
export interface SignUpProfile {
  displayName?: string;
  avatarUrl?: string;
}

export interface AuthProvider {
  /** Create a new identity. May require email verification before activation. */
  signUp(credentials: EmailPasswordCredentials, profile?: SignUpProfile): Promise<AuthIdentity>;
  /** Authenticate an existing identity and establish a session. */
  signIn(credentials: EmailPasswordCredentials): Promise<AuthIdentity>;
  /** Terminate the active session. */
  signOut(): Promise<void>;
  /** Return the validated current identity, or null if unauthenticated. */
  getIdentity(): Promise<AuthIdentity | null>;
  /** Refresh the active session, returning the identity or null if invalid. */
  refresh(): Promise<AuthIdentity | null>;
  /** Send a password reset email. Never reveals whether the address exists. */
  requestPasswordReset(email: string): Promise<void>;
}
