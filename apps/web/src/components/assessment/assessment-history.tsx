'use client';

import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { AssessmentVersionSummary } from '@fitness/types';
import { assessmentApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatOption } from './steps';

function VersionCard({ item }: { item: AssessmentVersionSummary }) {
  const p = item.profile;
  const date = new Date(item.createdAt).toLocaleString();
  const rows: Array<[string, string]> = [
    ['Primary goal', formatOption(p.primaryGoal)],
    ['BMI', `${p.bmi} (${formatOption(p.bmiCategory)})`],
    ['TDEE', `${p.tdee} kcal`],
    ['Activity', formatOption(p.activityLevel)],
    ['Experience', formatOption(p.experienceLevel)],
    ['Recommended intensity', formatOption(p.recommendedIntensity)],
    ['Medical clearance', p.requiresMedicalClearance ? 'Required' : 'Not required'],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          Version {item.version}
          <span className="ml-2 text-sm font-normal text-muted-foreground">{date}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-2 border-b py-1">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export function AssessmentHistory() {
  const query = useInfiniteQuery({
    queryKey: ['assessment', 'history'],
    queryFn: ({ pageParam }) => assessmentApi.history(pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    retry: false,
  });

  if (query.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading history…</p>;
  }
  if (query.isError) {
    return <p className="text-sm text-destructive">Unable to load assessment history.</p>;
  }

  const versions = query.data?.pages.flatMap((page) => page.versions) ?? [];

  if (versions.length === 0) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardHeader>
          <CardTitle>No assessments yet</CardTitle>
          <CardDescription>
            Complete your fitness assessment to unlock your profile and see your history here.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <Button asChild>
            <Link href="/assessment">Start your first assessment</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Assessment history</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/assessment">Edit assessment</Link>
        </Button>
      </div>
      {versions.map((item) => (
        <VersionCard key={item.version} item={item} />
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
