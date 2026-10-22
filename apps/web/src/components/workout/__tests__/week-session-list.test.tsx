import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WeekSessionList } from '../week-session-list';
import { sampleSession, sampleVersion } from './test-utils';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe('WeekSessionList', () => {
  it('renders sessions with a link to the session detail and a status badge', () => {
    render(
      <WeekSessionList
        weekIndex={0}
        sessions={[sampleSession]}
        schedule={sampleVersion.schedule}
      />,
    );
    expect(screen.getByText('This week (Week 1)')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Upper A/ });
    expect(link).toHaveAttribute('href', '/workouts/sessions/s1?week=0');
    expect(screen.getByText('Scheduled')).toBeInTheDocument();
  });

  it('shows an empty message when there are no sessions', () => {
    render(<WeekSessionList weekIndex={0} sessions={[]} schedule={sampleVersion.schedule} />);
    expect(screen.getByText(/No sessions scheduled/)).toBeInTheDocument();
  });
});
