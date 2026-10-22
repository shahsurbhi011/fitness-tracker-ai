'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';

/**
 * Confirmation dialog for regeneration. Explains that a new immutable version is
 * created and the current one is preserved in history (PD-VER-02, PD-PZ-03).
 * Accessibility (Phase 4): labelled/‑described, Escape to close, focus trap, and
 * focus return to the trigger.
 */
export function RegenerateDialog({
  open,
  pending,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    // Remember the element that had focus so we can restore it on close.
    triggerRef.current = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !pending) {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      triggerRef.current?.focus?.();
    };
  }, [open, pending, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="regenerate-title"
      aria-describedby="regenerate-desc"
    >
      <div ref={panelRef} className="w-full max-w-md rounded-lg bg-background p-6 shadow-lg">
        <h2 id="regenerate-title" className="text-lg font-semibold">
          Regenerate your plan?
        </h2>
        <p id="regenerate-desc" className="mt-2 text-sm text-muted-foreground">
          This creates a new plan version from your latest fitness assessment. Your current version
          is kept and remains viewable in your workout history.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
          <Button ref={confirmRef} onClick={onConfirm} disabled={pending}>
            {pending ? 'Regenerating…' : 'Regenerate'}
          </Button>
        </div>
      </div>
    </div>
  );
}
