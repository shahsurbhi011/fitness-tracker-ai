import { describe, expect, it } from 'vitest';
import { planRecovery } from '../engines/recovery-engine';
import { FULL_BODY_3DAY, PPL_6DAY } from './fixtures';

describe('RecoveryEngine', () => {
  it('marks a deload week for a 4-week mesocycle', () => {
    const layout = planRecovery(FULL_BODY_3DAY, 3, 4);
    expect(layout.deloadWeekIndex).toBe(3);
  });

  it('does not mark a deload for a short mesocycle', () => {
    const layout = planRecovery(FULL_BODY_3DAY, 3, 3);
    expect(layout.deloadWeekIndex).toBeNull();
  });

  it('guarantees a rest day for a 6-day split', () => {
    const layout = planRecovery(PPL_6DAY, 6, 4);
    expect(layout.restDayCount).toBeGreaterThanOrEqual(1);
  });

  it('reports feasible spacing for full body ≤ 4 days', () => {
    expect(planRecovery(FULL_BODY_3DAY, 3, 4).spacingOk).toBe(true);
  });

  it('flags infeasible spacing for full body > 4 days', () => {
    expect(planRecovery({ ...FULL_BODY_3DAY, daysPerWeek: 5 }, 5, 4).spacingOk).toBe(false);
  });
});
