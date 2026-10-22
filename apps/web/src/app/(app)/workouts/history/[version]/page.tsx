'use client';

import { use } from 'react';
import { VersionDetailView } from '@/components/workout/version-detail-view';

// /workouts/history/{version} — read-only past version (Packet 004 Phase 3, screen E).
export default function VersionDetailPage({ params }: { params: Promise<{ version: string }> }) {
  const { version } = use(params);
  const parsed = Number(version);
  return <VersionDetailView version={Number.isFinite(parsed) ? parsed : -1} />;
}
