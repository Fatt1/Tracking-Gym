import { describe, expect, it } from 'vitest';
import type { WeeklyScheduleDay, WorkoutDay } from '../../types/gym';
import {
  formatDateKey,
  formatDuration,
  normalizeVietnamese,
  resolveWorkoutForDate,
} from '../schedule';

const weeklySchedule: WeeklyScheduleDay[] = [
  { dayOfWeek: 0, muscleGroups: [], isRestDay: true, updatedAt: 1 }, // Sunday rest
  { dayOfWeek: 4, muscleGroups: ['Ngực', 'Bụng'], isRestDay: false, updatedAt: 1 }, // Thursday (2026-12-17)
];

describe('resolveWorkoutForDate', () => {
  it('returns existingWorkout directly when present', () => {
    const existing: WorkoutDay = {
      date: '2026-12-17',
      muscleGroups: ['Lưng'],
      memberStatus: { p1: 'workout', p2: 'rest' },
      updatedAt: 123,
    };

    const resolved = resolveWorkoutForDate('2026-12-17', existing, weeklySchedule, ['p1', 'p2']);
    expect(resolved).toEqual(existing);
  });

  it('falls back to weeklySchedule workout day when no existingWorkout', () => {
    // 2026-12-17 is Thursday (dayOfWeek = 4)
    const resolved = resolveWorkoutForDate('2026-12-17', undefined, weeklySchedule, ['p1', 'p2']);
    expect(resolved.muscleGroups).toEqual(['Ngực', 'Bụng']);
    expect(resolved.memberStatus).toEqual({ p1: 'workout', p2: 'workout' });
  });

  it('sets all members to rest when weeklySchedule marks isRestDay = true', () => {
    // 2026-12-20 is Sunday (dayOfWeek = 0)
    const resolved = resolveWorkoutForDate('2026-12-20', undefined, weeklySchedule, ['p1', 'p2']);
    expect(resolved.muscleGroups).toEqual([]);
    expect(resolved.memberStatus).toEqual({ p1: 'rest', p2: 'rest' });
  });
});

describe('formatDateKey and normalizeVietnamese', () => {
  it('formats Date to YYYY-MM-DD', () => {
    expect(formatDateKey(new Date(2026, 11, 5))).toBe('2026-12-05');
  });

  it('normalizes Vietnamese diacritics and đ/Đ', () => {
    expect(normalizeVietnamese('Đẩy Ngực Trên')).toBe('day nguc tren');
  });

  it('formats duration seconds to HH:MM:SS', () => {
    expect(formatDuration(0)).toBe('00:00:00');
    expect(formatDuration(65)).toBe('00:01:05');
    expect(formatDuration(3665)).toBe('01:01:05');
  });
});
