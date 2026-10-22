'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWorkoutHistory } from './use-workout';
import { PlanWeekView } from './plan-week-view';
import { SafetyDisclaimerBanner } from './safety-disclaimer-banner';
import { WorkoutError, WorkoutLoading } from './workout-states';
import { label } from './selectors';

/**
 * Read-only view of a past version (history is immutable — no completion here).
 * Reads from the history query cache; fetches further pages until the requested
 * version is found (no per-version endpoint exists — snapshots are complete).
 */
export function VersionDetailView({ version }: { version: number }) {
  const query = useWorkoutHistory();
  const versions = query.data?.pages.flatMap((page) => page.versions) ?? [];
  const match = versions.find((v) => v.version === version);

  useEffect(() => {
    if (!match && query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage();
    }
  }, [match, query]);

  if (query.isLoading || (!match && query.hasNextPage)) return <WorkoutLoading />;
  if (query.isError) return <WorkoutError onRetry={() => query.refetch()} />;

  if (!match) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardHeader>
          <CardTitle>Version not found</CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/workouts/history">Back to history</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">
          Version {match.version} · {label(match.goal)} · {label(match.splitType)}
        </h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/workouts/history">Back</Link>
        </Button>
      </div>
      <SafetyDisclaimerBanner safety={match.safety} />
      <PlanWeekView schedule={match.schedule} />
    </div>
  );
}
