/**
 * Shared validation surface.
 *
 * Re-exports a single Zod instance so client and server share one validation
 * library and version (00_Project_Constitution.md — "Shared validation";
 * 06_API_Architecture.md §7), plus the centralized Identity & Access Management
 * schemas (Packet 002 §20, §9.4-J/L). Schemas are `.strict()` so unknown fields
 * are rejected.
 */
import { z } from 'zod';
import {
  AVATAR_URL_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@fitness/config';

export { z };

/** Normalized email (trimmed, lowercased, RFC-validated). */
export const emailSchema = z.string().trim().toLowerCase().email();

/** Password meeting the platform policy (min length per config). */
export const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH);

/** Optional display name, length-bounded. */
export const displayNameSchema = z.string().trim().min(1).max(DISPLAY_NAME_MAX_LENGTH);

/** Optional avatar URL, http(s) and length-bounded. */
export const avatarUrlSchema = z.string().url().max(AVATAR_URL_MAX_LENGTH);

/** POST /api/v1/auth/register */
export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    displayName: displayNameSchema.optional(),
    avatarUrl: avatarUrlSchema.optional(),
  })
  .strict();

/** POST /api/v1/auth/login (login does not re-assert the full password policy). */
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1),
  })
  .strict();

/** POST /api/v1/auth/password/reset */
export const passwordResetSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

/** PATCH /api/v1/auth/profile */
export const profileUpdateSchema = z
  .object({
    displayName: displayNameSchema.optional(),
    avatarUrl: avatarUrlSchema.optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

// --- Fitness Assessment (Packet 003) ----------------------------------------

export * from './assessment';

// --- Workout Engine (Packet 004) --------------------------------------------

export * from './workout';
