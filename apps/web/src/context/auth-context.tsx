'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Profile } from '@fitness/types';
import { ApiClientError, authApi } from '@/lib/api';

const SESSION_KEY = ['auth', 'session'] as const;

interface AuthContextValue {
  profile: Profile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  emailVerified: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<{ verificationRequired: boolean }>;
  logout: () => Promise<void>;
  requestPasswordReset: (input: { email: string }) => Promise<void>;
  updateProfile: (input: {
    displayName?: string;
    avatarUrl?: string;
    onboardingCompleted?: boolean;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Session-aware auth context backed by TanStack Query (ADR-007). The session is
 * derived from GET /api/v1/auth/session (server-authoritative; httpOnly cookies),
 * never from client-held tokens. Auth actions are mutations that invalidate the
 * session query.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const session = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      try {
        return await authApi.session();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 30_000,
  });

  const invalidateSession = () => queryClient.invalidateQueries({ queryKey: SESSION_KEY });

  const loginMutation = useMutation({ mutationFn: authApi.login, onSuccess: invalidateSession });
  const registerMutation = useMutation({ mutationFn: authApi.register });
  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => queryClient.setQueryData(SESSION_KEY, null),
  });
  const resetMutation = useMutation({ mutationFn: authApi.requestPasswordReset });
  const updateMutation = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: invalidateSession,
  });

  const value: AuthContextValue = {
    profile: session.data?.profile ?? null,
    isAuthenticated: Boolean(session.data?.profile),
    isLoading: session.isLoading,
    emailVerified: session.data?.emailVerified ?? false,
    login: async (input) => {
      await loginMutation.mutateAsync(input);
    },
    register: async (input) => {
      const result = await registerMutation.mutateAsync(input);
      return { verificationRequired: result.verificationRequired };
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
    requestPasswordReset: async (input) => {
      await resetMutation.mutateAsync(input);
    },
    updateProfile: async (input) => {
      await updateMutation.mutateAsync(input);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
