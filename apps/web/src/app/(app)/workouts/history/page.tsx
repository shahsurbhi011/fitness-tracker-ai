import { WorkoutHistoryList } from '@/components/workout/workout-history-list';

// /workouts/history — Workout & Version History (Packet 004 Phase 3, screen D).
export default function WorkoutHistoryPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Workout history</h1>
      <WorkoutHistoryList />
    </div>
  );
}
