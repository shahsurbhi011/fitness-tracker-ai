'use client';

import { useState } from 'react';
import { ApiClientError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { CurrentPlanCard } from './current-plan-card';
import { WeekSessionList } from './week-session-list';
import { RegenerateDialog } from './regenerate-dialog';
import { NoPlanEmptyState, WorkoutError, WorkoutLoading } from './workout-states';
import { LiveRegion } from './live-region';
import { useGeneratePlan, useLatestPlan, useSessions } from './use-workout';

/** Workout Dashboard (screen A). Orchestrates plan + current-week sessions. */
export function WorkoutDashboard() {
  const planQuery = useLatestPlan();
  const generate = useGeneratePlan();
  const [dialogOpen, setDialogOpen] = useState(false);

  const result = planQuery.data ?? null;
  // currentWeekIndex is server-authoritative (decision #3) — never computed here.
  const sessionsQuery = useSessions(result?.currentWeekIndex);

  if (planQuery.isLoading) return <WorkoutLoading />;
  if (planQuery.isError) return <WorkoutError onRetry={() => planQuery.refetch()} />;

  // No plan yet → guided generation.
  if (!result) {
    const genError =
      generate.error instanceof ApiClientError && generate.error.code === 'NOT_FOUND'
        ? 'no_assessment'
        : generate.isError
          ? 'generic'
          : null;
    return (
      <NoPlanEmptyState
        onGenerate={() => generate.mutate()}
        generating={generate.isPending}
        error={genError}
      />
    );
  }

  const onRegenerate = async () => {
    try {
      await generate.mutateAsync();
      setDialogOpen(false);
    } catch {
      setDialogOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Workouts</h1>
        <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
          Regenerate
        </Button>
      </div>

      <CurrentPlanCard plan={result.plan} version={result.version} />

      {sessionsQuery.data ? (
        <WeekSessionList
          weekIndex={result.currentWeekIndex}
          sessions={sessionsQuery.data.sessions}
          schedule={result.version.schedule}
        />
      ) : null}

      <RegenerateDialog
        open={dialogOpen}
        pending={generate.isPending}
        onConfirm={onRegenerate}
        onCancel={() => setDialogOpen(false)}
      />

      <LiveRegion
        message={
          generate.isPending
            ? 'Generating your workout plan…'
            : generate.isSuccess
              ? 'Your workout plan is ready.'
              : ''
        }
      />
    </div>
  );
}
