import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DayCard } from '../day-card';
import { sampleVersion } from './test-utils';

const day = sampleVersion.schedule[0]!.days[0]!;

describe('DayCard', () => {
  it('renders the day label, exercise, and prescription summary', () => {
    render(<DayCard day={day} />);
    expect(screen.getByText('Upper A')).toBeInTheDocument();
    expect(screen.getByText('Barbell Bench Press')).toBeInTheDocument();
    expect(screen.getByText(/3 × 8–12 @ RIR 2 · rest 60s/)).toBeInTheDocument();
  });

  it('renders warm-up and cooldown sections', () => {
    render(<DayCard day={day} />);
    expect(screen.getByText('Warm-up')).toBeInTheDocument();
    expect(screen.getByText('Cooldown')).toBeInTheDocument();
  });

  it('shows a status badge when provided', () => {
    render(<DayCard day={day} status="completed" />);
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });
});
