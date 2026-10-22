import type { PlanDay, SessionStatus } from '@fitness/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from './status-badge';
import { label, prescriptionSummary } from './selectors';

/** One training day: exercises, cardio, warm-up/cooldown. Presentational only. */
export function DayCard({
  day,
  status,
  footer,
}: {
  day: PlanDay;
  status?: SessionStatus | null;
  footer?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{day.label}</CardTitle>
        {status ? <StatusBadge status={status} /> : null}
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {day.warmup.length > 0 ? (
          <section>
            <h4 className="mb-1 font-medium">Warm-up</h4>
            <ul className="list-disc pl-5 text-muted-foreground">
              {day.warmup.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {day.exercises.length > 0 ? (
          <section>
            <h4 className="mb-1 font-medium">Exercises</h4>
            <ul className="space-y-1">
              {day.exercises.map((rx) => (
                <li
                  key={rx.exerciseId}
                  className="flex flex-col border-b py-1 sm:flex-row sm:justify-between"
                >
                  <span>{rx.name}</span>
                  <span className="text-muted-foreground">{prescriptionSummary(rx)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="text-muted-foreground">No prescribed exercises for this day.</p>
        )}

        {day.cardio.length > 0 ? (
          <section>
            <h4 className="mb-1 font-medium">Cardio</h4>
            <ul className="text-muted-foreground">
              {day.cardio.map((c, i) => (
                <li key={i}>
                  {c.minutes} min · {label(c.intensity)} · your choice of modality
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {day.cooldown.length > 0 ? (
          <section>
            <h4 className="mb-1 font-medium">Cooldown</h4>
            <ul className="list-disc pl-5 text-muted-foreground">
              {day.cooldown.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {footer}
      </CardContent>
    </Card>
  );
}
