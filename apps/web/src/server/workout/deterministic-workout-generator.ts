/**
 * DeterministicWorkoutGenerator (Packet 004 §12, §27). Implements the
 * `WorkoutGenerator` seam (PD-AI-01). Pure: no I/O, no randomness, no wall-clock.
 * Composes the rule engines in the §12 order via the immutable
 * WorkoutGenerationContext:
 *   2 Safety(pre-pass) → 4 Volume → 5 Recovery → 6 Selection → 7 Intensity →
 *   8 Safety(enforce) + Warmup → 9 Progression → 10 Quality.
 * (Eligibility (1) and SplitSelection (3) are run by WorkoutService, which passes
 * the resolved template in — the seam input carries a single template.)
 *
 * Determinism: identical inputs ⇒ identical WorkoutPlanVersion (excluding the
 * DB-assigned `version`/`createdAt`, which the generator emits as 0/'' and the
 * service overlays from the persisted row).
 */
import type { WorkoutGenerationInput, WorkoutGenerator, WorkoutPlanVersion } from '@fitness/types';
import { MAX_TRAINING_DAYS, MESOCYCLE_WEEKS, WORKOUT_GENERATOR_ID } from '@fitness/config';
import { createContext, withContext } from './context';
import { buildSafetyContext, enforceSafety } from './engines/safety-rule-engine';
import { planRecovery } from './engines/recovery-engine';
import { distributeVolume } from './engines/volume-engine';
import { selectExercises } from './engines/exercise-selection-engine';
import { applyIntensity } from './engines/intensity-engine';
import { applyWarmup } from './engines/warmup-engine';
import { expandMesocycle } from './engines/progression-engine';
import { validatePlan } from './engines/workout-quality-engine';
import type { WorkoutGenerationContext } from './types';

export function createDeterministicWorkoutGenerator(): WorkoutGenerator {
  return {
    generate(input: WorkoutGenerationInput): WorkoutPlanVersion {
      const { profile, catalog, template } = input;
      const weeks = MESOCYCLE_WEEKS;
      const effectiveDays = Math.max(
        1,
        Math.min(profile.trainingFrequencyPerWeek, template.daysPerWeek, MAX_TRAINING_DAYS),
      );

      let ctx: WorkoutGenerationContext = createContext({
        profile,
        catalog,
        template,
        splitType: template.splitType,
        effectiveDays,
        weeks,
      });

      // Step 2 — Safety pre-pass
      const safety = buildSafetyContext(profile);
      ctx = withContext(ctx, { safety });

      // Step 5 — Recovery layout (deload marker + spacing)
      const layout = planRecovery(template, effectiveDays, weeks);
      ctx = withContext(ctx, { layout });

      // Step 4 — Volume distribution (deterministic)
      const volume = distributeVolume(template, effectiveDays, profile);
      ctx = withContext(ctx, { volume });

      // Step 6 — Exercise selection (equipment + safety filters)
      const selection = selectExercises(volume.days, catalog, profile, safety);

      // Step 7 — Intensity (goal × experience + cap)
      const intensityDays = applyIntensity(selection.days, profile, safety.intensityCap);

      // Step 8 — Safety enforcement (authoritative) + warm-up
      const enforced = enforceSafety(intensityDays, safety, catalog);
      const baseDays = enforced.days.map(applyWarmup);
      ctx = withContext(ctx, {
        baseDays,
        safetySummary: enforced.summary,
        dropped: [...selection.dropped, ...enforced.dropped],
      });

      // Step 9 — Progression (mesocycle + deload)
      const expanded = expandMesocycle(
        baseDays,
        weeks,
        layout.deloadWeekIndex,
        safety.intensityCap,
      );

      // Step 10 — Quality validation
      const quality = validatePlan(expanded, safety, profile, catalog);
      ctx = withContext(ctx, { schedule: quality.schedule, quality: quality.report });

      return {
        version: 0, // assigned by the DB; service overlays the real value
        createdAt: '', // assigned by the DB; service overlays the real value
        generatorId: WORKOUT_GENERATOR_ID,
        goal: profile.primaryGoal,
        splitType: template.splitType,
        weeks,
        schedule: ctx.schedule ?? [],
        safety: ctx.safetySummary ?? enforced.summary,
      };
    },
  };
}
