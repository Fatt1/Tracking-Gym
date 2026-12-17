import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ExerciseLog, Profile, WeeklyScheduleDay, WorkoutDay } from '../../types/gym';
import { CalendarPage } from '../CalendarPage';

const profiles: Profile[] = [
  {
    id: 'p1',
    name: 'Phát',
    gender: 'male',
    age: 25,
    heightCm: 175,
    weightKg: 70,
    activityLevel: 1.55,
    updatedAt: 1,
  },
  {
    id: 'p2',
    name: 'Minh',
    gender: 'male',
    age: 26,
    heightCm: 170,
    weightKg: 65,
    activityLevel: 1.55,
    updatedAt: 1,
  },
];

const weeklySchedule: WeeklyScheduleDay[] = [
  { dayOfWeek: 0, muscleGroups: [], isRestDay: true, updatedAt: 1 },
  { dayOfWeek: 4, muscleGroups: ['Ngực', 'Bụng'], isRestDay: false, updatedAt: 1 },
];

const workoutsByDate: Record<string, WorkoutDay> = {
  '2026-12-17': {
    date: '2026-12-17',
    muscleGroups: ['Ngực', 'Bụng'],
    memberStatus: { p1: 'workout', p2: 'rest' },
    durationSeconds: 2700, // 45 mins
    updatedAt: 1,
  },
};

const logs: ExerciseLog[] = [
  {
    id: '2026-12-17_ex1_p1',
    workoutDate: '2026-12-17',
    exerciseId: 'ex1',
    exerciseName: 'Bench Press',
    profileId: 'p1',
    sets: 3,
    reps: 10,
    kg: 60,
    updatedAt: 1,
  },
];

describe('CalendarPage', () => {
  it('shows selected day summary with rest status and navigates to workout editor', () => {
    const onSelectDateToEdit = vi.fn();
    render(
      <CalendarPage
        profiles={profiles}
        workoutsByDate={workoutsByDate}
        weeklySchedule={weeklySchedule}
        exerciseLogs={logs}
        initialMonth={new Date(2026, 11, 1)}
        initialSelectedDate="2026-12-17"
        onSelectDateToEdit={onSelectDateToEdit}
        onSaveWeeklyScheduleDay={vi.fn()}
      />
    );

    expect(screen.getByText(/Ngực, Bụng/i)).toBeInTheDocument();
    expect(screen.getByText(/Bench Press/i)).toBeInTheDocument();
    expect(screen.getByText(/Minh: Nghỉ/i)).toBeInTheDocument();
    expect(screen.getByText(/45 phút/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mở buổi tập ngày này/i }));
    expect(onSelectDateToEdit).toHaveBeenCalledWith('2026-12-17');
  });
});
