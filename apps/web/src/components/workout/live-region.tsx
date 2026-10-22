/**
 * Visually-hidden polite live region for announcing async status changes
 * (plan generation, session completion) to assistive technology (Phase 4 a11y).
 */
export function LiveRegion({ message }: { message: string }) {
  return (
    <div aria-live="polite" role="status" className="sr-only">
      {message}
    </div>
  );
}
