'use client';

import Link from 'next/link';
import type { WorkoutPlanVersion } from '@fitness/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWorkoutHistory } from './use-workout';
import { WorkoutError, WorkoutLoading } from './workout-states';
import { label } from './selectors';

function VersionCard({ version }: { version: WorkoutPlanVersion }) {
  const date = new Date(version.createdAt).toLocaleString();
  return (
    <Link href={`/workouts/history/${version.version}`} className="block">
      <Card className="transition-colors hover:bg-accent">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">
            Version {version.version}
            <span className="ml-2 text-sm font-normal text-muted-foreground">{date}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {label(version.goal)} · {label(version.splitType)} · {version.weeks} weeks
        </CardContent>
      </Card>
    </Link>
  );
}

/** Newest-first paginated version history (decision #7). */
export function WorkoutHistoryList() {
  const query = useWorkoutHistory();

  if (query.isLoading) return <WorkoutLoading />;
  if (query.isError) return <WorkoutError onRetry={() => query.refetch()} />;

  const versions = query.data?.pages.flatMap((page) => page.versions) ?? [];

  if (versions.length === 0) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardHeader>
          <CardTitle>No previous versions yet</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Your plan versions will appear here after you generate or regenerate a plan.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {versions.map((version) => (
        <VersionCard key={version.version} version={version} />
      ))}
      {query.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
        >
          {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
        </Button>
      ) : null}
    </div>
  );
}
