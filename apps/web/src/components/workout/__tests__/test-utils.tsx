import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { WorkoutPlan, WorkoutPlanVersion, WorkoutSession } from '@fitness/types';
import type { WorkoutPlanResult } from '@/lib/api';

export function makeClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

export function renderWithClient(
  ui: ReactElement,
  client: QueryClient = makeClient(),
): RenderResult & { client: QueryClient } {
  return {
    client,
    ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>),
  };
}

export function makeWrapper(client: QueryClient = makeClient()) {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, Wrapper };
}

export const sampleVersion: WorkoutPlanVersion = {
  version: 1,
  createdAt: '2026-07-01T00:00:00.000Z',
  generatorId: 'deterministic@1',
  goal: 'build_muscle',
  splitType: 'upper_lower',
  weeks: 4,
  schedule: [
    {
      weekIndex: 0,
      isDeload: false,
      days: [
        {
          dayIndex: 0,
          label: 'Upper A',
          exercises: [
            {
              exerciseId: 'e1',
              exerciseSlug: 'barbell-bench-press',
              name: 'Barbell Bench Press',
              sets: 3,
              repRange: [8, 12],
              restSeconds: 60,
              targetRIR: 2,
            },
          ],
          cardio: [],
          warmup: ['5 minutes light cardio'],
          cooldown: ['Easy walking'],
        },
      ],
    },
  ],
  safety: {
    requiresMedicalClearance: false,
    appliedIntensityLevel: 'moderate',
    excludedContraindications: [],
    disclaimerId: 'workout-safety-disclaimer-v1',
  },
};

export const samplePlan: WorkoutPlan = {
  id: 'plan-1',
  status: 'active',
  currentVersion: 1,
  goal: 'build_muscle',
  splitType: 'upper_lower',
  weeks: 4,
  profileVersionRef: '1.0',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  deletedAt: null,
};

export const samplePlanResult: WorkoutPlanResult = {
  plan: samplePlan,
  version: sampleVersion,
  currentWeekIndex: 0,
};

export const sampleSession: WorkoutSession = {
  id: 's1',
  planId: 'plan-1',
  planVersion: 1,
  weekIndex: 0,
  dayIndex: 0,
  status: 'scheduled',
  completedAt: null,
};
