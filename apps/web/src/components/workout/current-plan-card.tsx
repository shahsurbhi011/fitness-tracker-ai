import Link from 'next/link';
import type { WorkoutPlan, WorkoutPlanVersion } from '@fitness/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SafetyDisclaimerBanner } from './safety-disclaimer-banner';
import { label } from './selectors';

/**
 * Summary of the active plan. Internal engine metrics (quality/recovery scores,
 * engine/generator version) are intentionally NOT displayed (decision #8).
 */
export function CurrentPlanCard({
  plan,
  version,
}: {
  plan: WorkoutPlan;
  version: WorkoutPlanVersion;
}) {
  const rows: Array<[string, string]> = [
    ['Goal', label(version.goal)],
    ['Split', label(version.splitType)],
    ['Program length', `${version.weeks} weeks`],
    ['Version', `v${plan.currentVersion}`],
    ['Intensity', label(version.safety.appliedIntensityLevel)],
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Your workout plan</CardTitle>
        <Button asChild variant="outline" size="sm">
          <Link href="/workouts/plan">View full program</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2 border-b py-1">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>
        <SafetyDisclaimerBanner safety={version.safety} />
      </CardContent>
    </Card>
  );
}
