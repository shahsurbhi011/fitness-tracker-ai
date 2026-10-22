'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PlanWeekView } from './plan-week-view';
import { SafetyDisclaimerBanner } from './safety-disclaimer-banner';
import { NoPlanEmptyState, WorkoutError, WorkoutLoading } from './workout-states';
import { useLatestPlan, useSessions } from './use-workout';
import { label } from './selectors';

/** Active Workout Plan (screen B) — full program, kept separate from the dashboard. */
export function ActivePlanView() {
  const planQuery = useLatestPlan();
  const result = planQuery.data ?? null;
  const sessionsQuery = useSessions(result?.currentWeekIndex);

  if (planQuery.isLoading) return <WorkoutLoading />;
  if (planQuery.isError) return <WorkoutError onRetry={() => planQuery.refetch()} />;
  if (!result) {
    return <NoPlanEmptyState onGenerate={() => {}} generating={false} error={null} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          {label(result.version.goal)} · {label(result.version.splitType)}
        </h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/workouts">Back to dashboard</Link>
        </Button>
      </div>
      <SafetyDisclaimerBanner safety={result.version.safety} />
      <PlanWeekView
        schedule={result.version.schedule}
        sessions={sessionsQuery.data?.sessions}
        initialWeek={result.currentWeekIndex}
      />
    </div>
  );
}
