/**
 * WarmupEngine (Packet 004 §16.1, PD-WM-04). Pure. Attaches generic, text-only
 * warm-up and cooldown lines to a day. Content is generic (⚠ pending refinement)
 * and identical across days in MVP.
 */
import type { PlanDay } from '@fitness/types';
import { WARMUP_DEFAULTS } from '@fitness/config';

export function applyWarmup(day: PlanDay): PlanDay {
  return {
    ...day,
    warmup: [...WARMUP_DEFAULTS.warmup],
    cooldown: [...WARMUP_DEFAULTS.cooldown],
  };
}
