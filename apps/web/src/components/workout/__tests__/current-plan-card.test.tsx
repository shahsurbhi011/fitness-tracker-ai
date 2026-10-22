import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CurrentPlanCard } from '../current-plan-card';
import { samplePlan, sampleVersion } from './test-utils';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe('CurrentPlanCard', () => {
  it('shows the plan summary', () => {
    render(<CurrentPlanCard plan={samplePlan} version={sampleVersion} />);
    expect(screen.getByText('Build Muscle')).toBeInTheDocument();
    expect(screen.getByText('Upper Lower')).toBeInTheDocument();
    expect(screen.getByText('v1')).toBeInTheDocument();
    expect(screen.getByText('4 weeks')).toBeInTheDocument();
  });

  it('never displays internal engine metrics (decision #8)', () => {
    render(<CurrentPlanCard plan={samplePlan} version={sampleVersion} />);
    expect(screen.queryByText(/deterministic/i)).toBeNull(); // generator/engine version
    expect(screen.queryByText(/quality/i)).toBeNull();
    expect(screen.queryByText(/recovery score/i)).toBeNull();
    expect(screen.queryByText(/generator/i)).toBeNull();
  });
});
