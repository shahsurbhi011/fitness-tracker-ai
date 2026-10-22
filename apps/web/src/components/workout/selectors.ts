/**
 * Pure presentational selectors for the Workout Experience (Packet 004 Phase 3).
 * These do NOT compute business values — no `currentWeekIndex` (server-owned,
 * decision #3), no scores. They only join/format already-fetched server data.
 */
import type { PlanDay, PlanWeek, SessionStatus, WorkoutSession } from '@fitness/types';

const TITLE = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Human label for an enum-ish value (e.g. 'push_pull_legs' → 'Push Pull Legs'). */
export function label(value: string): string {
  return TITLE(value);
}

/** Find the session for a (week, day) coordinate. */
export function findSession(
  sessions: readonly WorkoutSession[],
  weekIndex: number,
  dayIndex: number,
): WorkoutSession | null {
  return sessions.find((s) => s.weekIndex === weekIndex && s.dayIndex === dayIndex) ?? null;
}

/** Status of a (week, day), or null when unknown. */
export function dayStatus(
  sessions: readonly WorkoutSession[],
  weekIndex: number,
  dayIndex: number,
): SessionStatus | null {
  return findSession(sessions, weekIndex, dayIndex)?.status ?? null;
}

/** Resolve a PlanDay from a schedule by coordinate (for session detail). */
export function findDay(
  schedule: readonly PlanWeek[],
  weekIndex: number,
  dayIndex: number,
): PlanDay | null {
  const week = schedule.find((w) => w.weekIndex === weekIndex);
  return week?.days.find((d) => d.dayIndex === dayIndex) ?? null;
}

/** "3 × 8–12 @ RIR 2 · rest 60s" prescription summary. */
export function prescriptionSummary(rx: {
  sets: number;
  repRange: [number, number];
  restSeconds: number;
  targetRIR: number;
}): string {
  return `${rx.sets} × ${rx.repRange[0]}–${rx.repRange[1]} @ RIR ${rx.targetRIR} · rest ${rx.restSeconds}s`;
}
