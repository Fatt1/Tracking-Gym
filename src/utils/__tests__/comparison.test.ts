import { describe, expect, it } from 'vitest';
import type { ExerciseLog } from '../../types/gym';
import { compareWithPreviousLog } from '../comparison';

const makeLog = (overrides: Partial<ExerciseLog>): ExerciseLog => ({
  id: '2026-12-10_ex1_p1',
  workoutDate: '2026-12-10',
  exerciseId: 'ex1',
  exerciseName: 'Bench Press',
  profileId: 'p1',
  sets: 3,
  reps: 10,
  kg: 60,
  updatedAt: 1000,
  ...overrides,
});

describe('compareWithPreviousLog', () => {
  it('returns status "first" when no prior log exists before currentDate', () => {
    const logs: ExerciseLog[] = [
      makeLog({ workoutDate: '2026-12-17' }), // same day, ignored
      makeLog({ workoutDate: '2026-12-20' }), // future day, ignored
      makeLog({ workoutDate: '2026-12-10', profileId: 'p2' }), // other person
    ];

    const result = compareWithPreviousLog(
      { sets: 3, reps: 10, kg: 60 },
      logs,
      'ex1',
      'p1',
      '2026-12-17'
    );

    expect(result).toEqual({
      previousLog: null,
      kgDiff: 0,
      setsDiff: 0,
      repsDiff: 0,
      status: 'first',
    });
  });

  it('picks the most recent log before currentDate and computes positive kgDiff', () => {
    const older = makeLog({ workoutDate: '2026-12-01', kg: 50, sets: 3, reps: 8 });
    const latest = makeLog({ workoutDate: '2026-12-12', kg: 57.5, sets: 3, reps: 10 });
    const logs = [older, latest];

    const result = compareWithPreviousLog(
      { sets: 3, reps: 10, kg: 60 },
      logs,
      'ex1',
      'p1',
      '2026-12-17'
    );

    expect(result.previousLog).toEqual(latest);
    expect(result.kgDiff).toBe(2.5);
    expect(result.status).toBe('up');
  });

  it('handles bodyweight exercises with kg = 0 cleanly', () => {
    const prev = makeLog({ workoutDate: '2026-12-12', kg: 0, sets: 3, reps: 12 });
    const result = compareWithPreviousLog(
      { sets: 3, reps: 15, kg: 0 },
      [prev],
      'ex1',
      'p1',
      '2026-12-17'
    );

    expect(result.kgDiff).toBe(0);
    expect(result.repsDiff).toBe(3);
    expect(result.status).toBe('same');
  });

  it('returns status "down" when current kg is lower than previous', () => {
    const prev = makeLog({ workoutDate: '2026-12-12', kg: 65 });
    const result = compareWithPreviousLog(
      { sets: 3, reps: 10, kg: 60 },
      [prev],
      'ex1',
      'p1',
      '2026-12-17'
    );

    expect(result.kgDiff).toBe(-5);
    expect(result.status).toBe('down');
  });
});
