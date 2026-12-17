import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const onSnapshotMock = vi.fn();

vi.mock('../../lib/firebase', () => ({
  db: { __mock: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ name })),
  onSnapshot: (...args: unknown[]) => onSnapshotMock(...args),
}));

vi.mock('../../services/firestoreService', () => ({
  buildExerciseLogId: vi.fn(() => 'id'),
  deleteExercise: vi.fn(),
  deleteExerciseLogsForWorkoutExercise: vi.fn(),
  saveExercise: vi.fn(() => new Promise(() => {})), // hangs intentionally
  saveWeeklyScheduleDay: vi.fn(() => new Promise(() => {})),
  saveWorkoutDay: vi.fn(),
  updateWorkoutMemberStatus: vi.fn(),
  upsertExerciseLog: vi.fn(),
  upsertProfile: vi.fn(() => new Promise(() => {})), // hangs intentionally
}));

import { useGymData } from '../useGymData';

describe('useGymData', () => {
  it('stops loading immediately when profiles snapshot is empty even if seed writes are pending', () => {
    onSnapshotMock.mockImplementation((col: { name: string }, onNext: (snap: unknown) => void) => {
      if (col.name === 'profiles') {
        onNext({ empty: true, docs: [] });
      }
      return vi.fn();
    });

    const { result } = renderHook(() => useGymData());
    expect(result.current.loading).toBe(false);
    expect(result.current.profiles).toHaveLength(2);
  });
});
