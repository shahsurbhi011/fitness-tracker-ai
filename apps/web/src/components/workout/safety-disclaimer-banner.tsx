import type { PlanSafetySummary } from '@fitness/types';

/**
 * Surfaces the medical disclaimer and any low-intensity / clearance state with a
 * plan (Packet 004 §22, WK-WEB-005). Internal engine metrics are never shown.
 */
export function SafetyDisclaimerBanner({ safety }: { safety: PlanSafetySummary }) {
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      {safety.requiresMedicalClearance ? (
        <p className="mb-1 font-medium">
          Medical clearance recommended — this plan uses a lower training intensity for your safety.
        </p>
      ) : null}
      <p>
        This workout plan is general fitness guidance, not medical advice. Consult a qualified
        professional before starting, especially if you have any health conditions.
      </p>
    </div>
  );
}
