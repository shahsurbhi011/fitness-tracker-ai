'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** Full-page loading skeleton for workout screens. */
export function WorkoutLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

/** Retryable error panel. */
export function WorkoutError({ onRetry }: { onRetry?: () => void }) {
  return (
    <Card className="mx-auto max-w-md text-center">
      <CardHeader>
        <CardTitle>Something went wrong</CardTitle>
        <CardDescription>We couldn&apos;t load your workout data.</CardDescription>
      </CardHeader>
      {onRetry ? (
        <CardContent>
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

/** Guided empty state when the user has no plan (or no assessment). */
export function NoPlanEmptyState({
  onGenerate,
  generating,
  error,
}: {
  onGenerate: () => void;
  generating: boolean;
  error: 'no_assessment' | 'generic' | null;
}) {
  return (
    <Card className="mx-auto max-w-md text-center">
      <CardHeader>
        <CardTitle>No workout plan yet</CardTitle>
        <CardDescription>
          Generate a personalized, safe plan from your fitness assessment.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3">
        {error === 'no_assessment' ? (
          <>
            <p className="text-sm text-destructive">Complete your fitness assessment first.</p>
            <Button asChild>
              <Link href="/assessment">Go to assessment</Link>
            </Button>
          </>
        ) : (
          <>
            {error === 'generic' ? (
              <p className="text-sm text-destructive">Generation failed. Please try again.</p>
            ) : null}
            <Button onClick={onGenerate} disabled={generating}>
              {generating ? 'Generating…' : 'Generate my plan'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
