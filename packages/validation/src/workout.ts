/**
 * Workout Engine request/query validation schemas (Packet 004 §25.1).
 *
 * Shared contracts consumed by the Phase 2 API routes and web/mobile clients.
 * Enum/limit values come from `@fitness/config` (single source of truth).
 * Schemas are `.strict()` so unknown fields are rejected. Query numerics use
 * `z.coerce` because query-string values arrive as strings.
 */
import { z } from 'zod';
import { EQUIPMENT, MAX_PAGE_SIZE, MOVEMENT_PATTERNS, MUSCLE_GROUPS } from '@fitness/config';

/** GET /api/v1/exercises — browse the catalog (all filters optional). */
export const exerciseListQuerySchema = z
  .object({
    muscle: z.enum(MUSCLE_GROUPS).optional(),
    equipment: z.enum(EQUIPMENT).optional(),
    pattern: z.enum(MOVEMENT_PATTERNS).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
    cursor: z.string().min(1).optional(),
  })
  .strict();

/** GET /api/v1/workouts/sessions?week= — sessions for the current plan/week. */
export const sessionsWeekQuerySchema = z
  .object({
    week: z.coerce.number().int().min(0),
  })
  .strict();

/** POST /api/v1/workouts/sessions/{id}/complete — mark a session complete/skipped. */
export const sessionCompleteSchema = z
  .object({
    status: z.enum(['completed', 'skipped']).optional(),
  })
  .strict();

/** GET /api/v1/workouts/plan/history — cursor pagination. */
export const workoutHistoryQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
    cursor: z.string().min(1).optional(),
  })
  .strict();

export type ExerciseListQuery = z.infer<typeof exerciseListQuerySchema>;
export type SessionsWeekQuery = z.infer<typeof sessionsWeekQuerySchema>;
export type SessionCompleteInput = z.infer<typeof sessionCompleteSchema>;
export type WorkoutHistoryQuery = z.infer<typeof workoutHistoryQuerySchema>;
