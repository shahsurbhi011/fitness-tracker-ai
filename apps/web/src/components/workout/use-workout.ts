'use client';

/**
 * React Query hooks + cache keys for the Web Workout Experience (Packet 004
 * Phase 3). Consumes only the approved Phase 2 endpoints via `workoutApi`.
 * Generation is pessimistic (await server, then invalidate); session completion
 * is optimistic with rollback. The server owns `currentWeekIndex`.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type { WorkoutSession } from '@fitness/types';
import {
  ApiClientError,
  workoutApi,
  type SessionStatusChange,
  type WorkoutPlanResult,
} from '@/lib/api';

export const workoutKeys = {
  root: ['workout'] as const,
  latest: ['workout', 'plan', 'latest'] as const,
  history: ['workout', 'history'] as const,
  sessions: (week: number) => ['workout', 'sessions', week] as const,
};

/** Invalidate every workout query (used after a regeneration). */
export function invalidateWorkout(qc: QueryClient): void {
  qc.invalidateQueries({ queryKey: workoutKeys.latest });
  qc.invalidateQueries({ queryKey: ['workout', 'sessions'] });
  qc.invalidateQueries({ queryKey: workoutKeys.history });
}

/** Latest plan + version + server-authoritative currentWeekIndex. NOT_FOUND ⇒ null (no plan). */
export function useLatestPlan() {
  return useQuery<WorkoutPlanResult | null>({
    queryKey: workoutKeys.latest,
    queryFn: async () => {
      try {
        return await workoutApi.latest();
      } catch (error) {
        if (error instanceof ApiClientError && error.code === 'NOT_FOUND') return null;
        throw error;
      }
    },
    retry: false,
  });
}

/** Sessions for a given week (enabled only once the week is known). */
export function useSessions(week: number | undefined) {
  return useQuery({
    queryKey: workoutKeys.sessions(week ?? -1),
    queryFn: () => workoutApi.sessions(week as number),
    enabled: typeof week === 'number' && week >= 0,
  });
}

/** Newest-first paginated version history (decision #7). */
export function useWorkoutHistory() {
  return useInfiniteQuery({
    queryKey: workoutKeys.history,
    queryFn: ({ pageParam }) => workoutApi.history(pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    retry: false,
  });
}

/** Pessimistic generation/regeneration (decision #5). */
export function useGeneratePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => workoutApi.generate(),
    onSuccess: () => invalidateWorkout(qc),
  });
}

type SessionsCache = { sessions: WorkoutSession[] } | undefined;

/** Optimistic session completion/skip (decisions #4, #6) for a known week. */
export function useCompleteSession(week: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; status: SessionStatusChange }) =>
      workoutApi.completeSession(input.id, input.status),
    onMutate: async ({ id, status }) => {
      const key = workoutKeys.sessions(week);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<SessionsCache>(key);
      qc.setQueryData<SessionsCache>(key, (old) =>
        old
          ? {
              sessions: old.sessions.map((s) =>
                s.id === id
                  ? {
                      ...s,
                      status,
                      completedAt: status === 'completed' ? new Date().toISOString() : null,
                    }
                  : s,
              ),
            }
          : old,
      );
      return { previous, key };
    },
    onError: (_error, _input, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: workoutKeys.sessions(week) });
    },
  });
}
