'use client';

import Link from 'next/link';
import type { PlanWeek, WorkoutSession } from '@fitness/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from './status-badge';
import { findDay } from './selectors';

/**
 * This week's sessions with status + link to the session detail. `weekIndex` is
 * the server-authoritative current week (decision #3) — passed in, never computed.
 */
export function WeekSessionList({
  weekIndex,
  sessions,
  schedule,
}: {
  weekIndex: number;
  sessions: WorkoutSession[];
  schedule: PlanWeek[];
}) {
  const ordered = [...sessions].sort((a, b) => a.dayIndex - b.dayIndex);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">This week (Week {weekIndex + 1})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {ordered.length === 0 ? (
          <p className="text-muted-foreground">No sessions scheduled for this week.</p>
        ) : (
          ordered.map((session) => {
            const day = findDay(schedule, session.weekIndex, session.dayIndex);
            return (
              <Link
                key={session.id}
                href={`/workouts/sessions/${session.id}?week=${session.weekIndex}`}
                className="flex items-center justify-between rounded-md border px-3 py-2 hover:bg-accent"
              >
                <span>{day?.label ?? `Day ${session.dayIndex + 1}`}</span>
                <StatusBadge status={session.status} />
              </Link>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
