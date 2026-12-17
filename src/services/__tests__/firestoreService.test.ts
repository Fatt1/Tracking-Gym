import { beforeEach, describe, expect, it, vi } from 'vitest';

const setDocMock = vi.fn().mockResolvedValue(undefined);
const deleteDocMock = vi.fn().mockResolvedValue(undefined);
const docMock = vi.fn((_db, col, id) => ({ col, id }));
const collectionMock = vi.fn((_db, col) => ({ col }));

vi.mock('../../lib/firebase', () => ({
  db: { __mock: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/firestore', () => ({
  doc: (...args: unknown[]) => docMock(...(args as [unknown, string, string])),
  collection: (...args: unknown[]) => collectionMock(...(args as [unknown, string])),
  setDoc: (...args: unknown[]) => setDocMock(...args),
  deleteDoc: (...args: unknown[]) => deleteDocMock(...args),
}));

import { buildExerciseLogId, upsertExerciseLog } from '../firestoreService';

describe('firestoreService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds deterministic exerciseLog id from date, exerciseId, and profileId', () => {
    expect(buildExerciseLogId('2026-12-17', 'ex1', 'profile_1')).toBe(
      '2026-12-17_ex1_profile_1'
    );
  });

  it('upserts exerciseLog with deterministic doc id and merge: true', async () => {
    await upsertExerciseLog({
      workoutDate: '2026-12-17',
      exerciseId: 'ex1',
      exerciseName: 'Bench Press',
      profileId: 'profile_1',
      sets: 3,
      reps: 10,
      kg: 60,
    });

    expect(docMock).toHaveBeenCalledWith(
      { __mock: true },
      'exerciseLogs',
      '2026-12-17_ex1_profile_1'
    );
    expect(setDocMock).toHaveBeenCalledWith(
      { col: 'exerciseLogs', id: '2026-12-17_ex1_profile_1' },
      expect.objectContaining({
        id: '2026-12-17_ex1_profile_1',
        workoutDate: '2026-12-17',
        exerciseId: 'ex1',
        profileId: 'profile_1',
        sets: 3,
        reps: 10,
        kg: 60,
      }),
      { merge: true }
    );
  });
});
