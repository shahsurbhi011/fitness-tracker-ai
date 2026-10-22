'use client';

import { useRef, useState } from 'react';
import type { PlanWeek, WorkoutSession } from '@fitness/types';
import { cn } from '@/lib/utils';
import { DayCard } from './day-card';
import { dayStatus } from './selectors';

/** Full program view with an accessible week selector. Optionally overlays status. */
export function PlanWeekView({
  schedule,
  sessions,
  initialWeek = 0,
  renderDayFooter,
}: {
  schedule: PlanWeek[];
  sessions?: WorkoutSession[];
  initialWeek?: number;
  renderDayFooter?: (weekIndex: number, dayIndex: number) => React.ReactNode;
}) {
  const [activeWeek, setActiveWeek] = useState(initialWeek);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const week = schedule.find((w) => w.weekIndex === activeWeek) ?? schedule[0];
  if (!week) return null;

  function onTabKeyDown(event: React.KeyboardEvent, index: number) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + schedule.length) % schedule.length;
    const target = schedule[next];
    if (target) {
      setActiveWeek(target.weekIndex);
      tabRefs.current[next]?.focus();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Program weeks">
        {schedule.map((w, index) => {
          const selected = w.weekIndex === activeWeek;
          return (
            <button
              key={w.weekIndex}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`week-tab-${w.weekIndex}`}
              aria-selected={selected}
              aria-controls={`week-panel-${w.weekIndex}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveWeek(w.weekIndex)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={cn(
                'rounded-md border px-3 py-1 text-sm',
                selected
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-input hover:bg-accent',
              )}
            >
              Week {w.weekIndex + 1}
              {w.isDeload ? <span className="ml-1 text-xs opacity-80">(deload)</span> : null}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`week-panel-${week.weekIndex}`}
        aria-labelledby={`week-tab-${week.weekIndex}`}
        className="space-y-3"
      >
        {week.isDeload ? (
          <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
            Deload week — reduced volume and higher RIR to aid recovery.
          </p>
        ) : null}

        {week.days.map((day) => (
          <DayCard
            key={day.dayIndex}
            day={day}
            status={sessions ? dayStatus(sessions, week.weekIndex, day.dayIndex) : null}
            footer={renderDayFooter?.(week.weekIndex, day.dayIndex)}
          />
        ))}
      </div>
    </div>
  );
}
