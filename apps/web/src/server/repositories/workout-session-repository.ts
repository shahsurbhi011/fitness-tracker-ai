/**
 * Workout session repository (Packet 004 §26). Reads sessions and records
 * completion. RLS-scoped, owner-only. Sessions are created only by the
 * generation RPC (WK-DB-007) — this repository never inserts.
 */
import type { Database, WorkoutSession } from '@fitness/types';
import { errors } from '../http/errors';
import type { RequestClient } from '../supabase/client';

type SessionRow = Database['public']['Tables']['workout_sessions']['Row'];

function toSession(row: SessionRow): WorkoutSession {
  return {
    id: row.id,
    planId: row.plan_id,
    planVersion: row.plan_version,
    weekIndex: row.week_index,
    dayIndex: row.day_index,
    status: row.status as WorkoutSession['status'],
    completedAt: row.completed_at,
  };
}

export interface WorkoutSessionRepository {
  /** Sessions for the given (plan, version, week) — scoped to the active version
   * so regenerated plans never mix versions. */
  listForWeek(planId: string, planVersion: number, weekIndex: number): Promise<WorkoutSession[]>;
  /** Lowest week index that still has a `scheduled` session for the version
   * (server-authoritative current week — Packet 004 Phase 3 decision #3). */
  firstScheduledWeek(planId: string, planVersion: number): Promise<number | null>;
  complete(id: string, status: 'completed' | 'skipped'): Promise<WorkoutSession>;
}

export function createWorkoutSessionRepository(client: RequestClient): WorkoutSessionRepository {
  return {
    async listForWeek(planId, planVersion, weekIndex) {
      const { data, error } = await client
        .from('workout_sessions')
        .select('*')
        .eq('plan_id', planId)
        .eq('plan_version', planVersion)
        .eq('week_index', weekIndex)
        .order('day_index', { ascending: true });
      if (error) throw errors.internal('Unable to load sessions.');
      return (data ?? []).map(toSession);
    },

    async firstScheduledWeek(planId, planVersion) {
      const { data, error } = await client
        .from('workout_sessions')
        .select('week_index')
        .eq('plan_id', planId)
        .eq('plan_version', planVersion)
        .eq('status', 'scheduled')
        .order('week_index', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw errors.internal('Unable to resolve current week.');
      return data ? data.week_index : null;
    },

    async complete(id, status) {
      const { data: existing, error: readError } = await client
        .from('workout_sessions')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (readError) throw errors.internal('Unable to load session.');
      if (!existing) throw errors.notFound('Session not found.');
      if (existing.status !== 'scheduled') {
        throw errors.conflict('Session is already completed or skipped.');
      }

      const completedAt = status === 'completed' ? new Date().toISOString() : null;
      const { data, error } = await client
        .from('workout_sessions')
        .update({ status, completed_at: completedAt })
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw errors.internal('Unable to update session.');
      return toSession(data);
    },
  };
}
