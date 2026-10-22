/**
 * VolumeEngine (Packet 004 §16.5). Pure, deterministic Volume Distribution.
 * Starts from the template's base set counts and nudges each muscle group's
 * weekly volume into the experience band [min, max], never exceeding the cap.
 * Per-muscle accounting uses the slot's primary target muscle (targetMuscles[0]);
 * ties broken by (dayIndex, slotIndex). Bounded (guarded) and reproducible.
 */
import type { FitnessProfile, MuscleGroup, WorkoutTemplate } from '@fitness/types';
import { VOLUME_BY_EXPERIENCE } from '@fitness/config';
import type { ResolvedDay, VolumePlan } from '../types';

interface SlotRef {
  dayIndex: number;
  slotIndex: number;
  key: string;
}

const keyOf = (dayIndex: number, slotIndex: number) => `${dayIndex}:${slotIndex}`;

export function distributeVolume(
  template: WorkoutTemplate,
  effectiveDays: number,
  profile: FitnessProfile,
): VolumePlan {
  const band = VOLUME_BY_EXPERIENCE[profile.experienceLevel];
  const days = template.days.slice(0, effectiveDays);

  // Mutable working map of set counts, seeded from the template base values.
  const setCounts = new Map<string, number>();
  const refsByMuscle = new Map<MuscleGroup, SlotRef[]>();
  days.forEach((day, dayIndex) => {
    day.slots.forEach((slot, slotIndex) => {
      const key = keyOf(dayIndex, slotIndex);
      setCounts.set(key, slot.setCount);
      const muscle = slot.targetMuscles[0] ?? 'full_body';
      const refs = refsByMuscle.get(muscle) ?? [];
      refs.push({ dayIndex, slotIndex, key });
      refsByMuscle.set(muscle, refs);
    });
  });

  const getCount = (key: string) => setCounts.get(key) ?? 0;

  const weeklyByMuscle: Partial<Record<MuscleGroup, number>> = {};
  const muscles = [...refsByMuscle.keys()].sort();

  for (const muscle of muscles) {
    const refs = (refsByMuscle.get(muscle) ?? []).sort(
      (a, b) => a.dayIndex - b.dayIndex || a.slotIndex - b.slotIndex,
    );
    if (refs.length === 0) continue;
    const total = () => refs.reduce((sum, ref) => sum + getCount(ref.key), 0);

    // Raise toward the band minimum (round-robin), capping each slot at band.max.
    let cursor = 0;
    let guard = 0;
    const maxGuard = band.min * refs.length + 100;
    while (total() < band.min && guard < maxGuard) {
      const ref = refs[cursor % refs.length];
      if (ref && getCount(ref.key) < band.max) setCounts.set(ref.key, getCount(ref.key) + 1);
      cursor += 1;
      guard += 1;
    }

    // Lower toward the band maximum (remove from the last refs), floor of 1/slot.
    let tail = refs.length - 1;
    while (total() > band.max && tail >= 0) {
      const ref = refs[tail];
      if (ref && getCount(ref.key) > 1) setCounts.set(ref.key, getCount(ref.key) - 1);
      else tail -= 1;
    }

    weeklyByMuscle[muscle] = total();
  }

  const resolvedDays: ResolvedDay[] = days.map((day, dayIndex) => ({
    dayIndex: day.dayIndex,
    label: day.label,
    slots: day.slots.map((slot, slotIndex) => ({
      movementPattern: slot.movementPattern,
      targetMuscles: slot.targetMuscles,
      role: slot.role,
      setCount: getCount(keyOf(dayIndex, slotIndex)),
    })),
  }));

  return { days: resolvedDays, weeklyByMuscle };
}
