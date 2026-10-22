import type { SessionStatus } from '@fitness/types';
import { cn } from '@/lib/utils';

const STYLES: Record<SessionStatus, string> = {
  scheduled: 'bg-muted text-muted-foreground',
  completed: 'bg-green-100 text-green-800',
  skipped: 'bg-amber-100 text-amber-800',
};

const LABELS: Record<SessionStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  skipped: 'Skipped',
};

/** Small status chip for a workout session. */
export function StatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        STYLES[status],
      )}
    >
      {LABELS[status]}
    </span>
  );
}
