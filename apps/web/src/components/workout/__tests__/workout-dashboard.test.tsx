import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { ApiClientError } from '@/lib/api';
import { WorkoutDashboard } from '../workout-dashboard';
import { renderWithClient, samplePlanResult, sampleSession } from './test-utils';

const latest = vi.fn();
const sessions = vi.fn();
const generate = vi.fn();

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/lib/api', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/api')>();
  return {
    ...actual,
    workoutApi: {
      latest: () => latest(),
      sessions: (w: number) => sessions(w),
      generate: () => generate(),
      history: vi.fn(),
      planById: vi.fn(),
      completeSession: vi.fn(),
    },
  };
});

beforeEach(() => vi.clearAllMocks());

describe('WorkoutDashboard', () => {
  it('shows the guided empty state with a Generate action when there is no plan', async () => {
    latest.mockRejectedValue(new ApiClientError('NOT_FOUND', 'none', 404));
    renderWithClient(<WorkoutDashboard />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Generate my plan' })).toBeInTheDocument(),
    );
  });

  it('renders the plan summary and this-week sessions when a plan exists', async () => {
    latest.mockResolvedValue(samplePlanResult);
    sessions.mockResolvedValue({ sessions: [sampleSession] });
    renderWithClient(<WorkoutDashboard />);

    await waitFor(() => expect(screen.getByText('Your workout plan')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('This week (Week 1)')).toBeInTheDocument());
    // sessions fetched for the server-authoritative current week (0)
    expect(sessions).toHaveBeenCalledWith(0);
  });
});
