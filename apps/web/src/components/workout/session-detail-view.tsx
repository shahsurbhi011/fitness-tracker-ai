'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlanDay, WorkoutSession } from '@fitness/types';
import { ApiClientError, workoutApi, type SessionStatusChange } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DayCard } from './day-card';
import { StatusBadge } from './status-badge';
import { WorkoutError, WorkoutLoading } from './workout-states';
import { LiveRegion } from './live-region';
import { workoutKeys } from './use-workout';
import { findDay } from './selectors';

interface Resolved {
  day: PlanDay | null;
  session: WorkoutSession;
}

/**
 * Session Detail — resolves a session by id from the latest plan (scanning the
 * plan's weeks, since there is no per-session GET endpoint), renders the day's
 * prescription, and drives one-way completion (decisions #4, #6).
 */
export function SessionDetailView({ sessionId }: { sessionId: string }) {
  const qc = useQueryClient();
  const weekParam = useSearchParams().get('week');
  const weekHint =
    weekParam !== null && Number.isInteger(Number(weekParam)) ? Number(weekParam) : null;

  const query = useQuery<Resolved>({
    queryKey: ['workout', 'session', sessionId],
    queryFn: async () => {
      const latest = await workoutApi.latest();
      const resolve = (session: { weekIndex: number; dayIndex: number; id: string }): Resolved => ({
        day: findDay(latest.version.schedule, session.weekIndex, session.dayIndex),
        session: session as Resolved['session'],
      });

      // Fast path: the link carries the week, so fetch just that week.
      if (weekHint !== null && weekHint >= 0 && weekHint < latest.version.weeks) {
        const { sessions } = await workoutApi.sessions(weekHint);
        const hit = sessions.find((s) => s.id === sessionId);
        if (hit) return resolve(hit);
      }

      // Fallback (deep link without a hint): scan the plan's weeks.
      for (let week = 0; week < latest.version.weeks; week += 1) {
        if (week === weekHint) continue;
        const { sessions } = await workoutApi.sessions(week);
        const session = sessions.find((s) => s.id === sessionId);
        if (session) return resolve(session);
      }
      throw new ApiClientError('NOT_FOUND', 'Session not found.', 404);
    },
    retry: false,
  });

  const complete = useMutation({
    mutationFn: (status: SessionStatusChange) => workoutApi.completeSession(sessionId, status),
    onMutate: async (status) => {
      const key = ['workout', 'session', sessionId] as const;
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Resolved>(key);
      if (previous) {
        qc.setQueryData<Resolved>(key, {
          ...previous,
          session: {
            ...previous.session,
            status,
            completedAt: status === 'completed' ? new Date().toISOString() : null,
          },
        });
      }
      return { previous, key };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['workout', 'session', sessionId] });
      const week = query.data?.session.weekIndex;
      if (typeof week === 'number') qc.invalidateQueries({ queryKey: workoutKeys.sessions(week) });
    },
  });

  if (query.isLoading) return <WorkoutLoading />;
  if (query.isError) {
    if (query.error instanceof ApiClientError && query.error.code === 'NOT_FOUND') {
      return (
        <Card className="mx-auto max-w-md text-center">
          <CardHeader>
            <CardTitle>Session not found</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/workouts">Back to workouts</Link>
            </Button>
          </CardContent>
        </Card>
      );
    }
    return <WorkoutError onRetry={() => query.refetch()} />;
  }

  if (!query.data) return <WorkoutLoading />;
  const { day, session } = query.data;
  const terminal = session.status !== 'scheduled';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          Week {session.weekIndex + 1} · {day?.label ?? `Day ${session.dayIndex + 1}`}
        </h1>
        <StatusBadge status={session.status} />
      </div>

      {day ? (
        <DayCard day={day} />
      ) : (
        <p className="text-sm text-muted-foreground">This session has no prescribed exercises.</p>
      )}

      <div className="flex gap-2">
        <Button
          onClick={() => complete.mutate('completed')}
          disabled={terminal || complete.isPending}
        >
          Mark complete
        </Button>
        <Button
          variant="outline"
          onClick={() => complete.mutate('skipped')}
          disabled={terminal || complete.isPending}
        >
          Skip
        </Button>
        <Button asChild variant="outline" className="ml-auto">
          <Link href="/workouts">Back</Link>
        </Button>
      </div>

      {terminal ? (
        <p className="text-sm text-muted-foreground">
          This session is {session.status}. Completion is final in this version.
        </p>
      ) : null}
      {complete.isError ? (
        <p className="text-sm text-destructive">
          Couldn&apos;t update the session. Please try again.
        </p>
      ) : null}

      <LiveRegion
        message={
          session.status === 'completed'
            ? 'Session marked complete.'
            : session.status === 'skipped'
              ? 'Session skipped.'
              : ''
        }
      />
    </div>
  );
}
