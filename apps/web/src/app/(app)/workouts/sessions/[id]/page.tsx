'use client';

import { Suspense, use } from 'react';
import { SessionDetailView } from '@/components/workout/session-detail-view';
import { WorkoutLoading } from '@/components/workout/workout-states';

// /workouts/sessions/{id} — Session Detail + completion (Packet 004 Phase 3, screen C).
export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<WorkoutLoading />}>
      <SessionDetailView sessionId={id} />
    </Suspense>
  );
}
