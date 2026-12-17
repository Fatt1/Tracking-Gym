import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Exercise, ExerciseLog, Profile, WorkoutDay } from '../../types/gym';
import { WorkoutPage } from '../WorkoutPage';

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

const exercises: Exercise[] = [
  { id: 'ex1', name: 'Bench Press', muscleGroup: 'Ngực', updatedAt: 1 },
];

const workout: WorkoutDay = {
  date: '2026-12-17',
  muscleGroups: ['Ngực'],
  memberStatus: { p1: 'workout', p2: 'workout' },
  updatedAt: 1,
};

const logs: ExerciseLog[] = [
  {
    id: '2026-12-10_ex1_p1',
    workoutDate: '2026-12-10',
    exerciseId: 'ex1',
    exerciseName: 'Bench Press',
    profileId: 'p1',
    sets: 3,
    reps: 10,
    kg: 57.5,
    updatedAt: 1,
  },
  {
    id: '2026-12-17_ex1_p1',
    workoutDate: '2026-12-17',
    exerciseId: 'ex1',
    exerciseName: 'Bench Press',
    profileId: 'p1',
    sets: 3,
    reps: 10,
    kg: 60,
    updatedAt: 2,
  },
];

describe('WorkoutPage', () => {
  it('toggles muscle groups, switches person 2 to rest, and updates weight via +2.5 stepper', () => {
    const onSaveWorkout = vi.fn().mockResolvedValue(undefined);
    const onUpsertLog = vi.fn().mockResolvedValue(undefined);
    const onRemoveExercise = vi.fn().mockResolvedValue(undefined);
    const onQuickCreate = vi.fn().mockResolvedValue('ex_new');

    render(
      <WorkoutPage
        selectedDate="2026-12-17"
        onChangeDate={vi.fn()}
        profiles={profiles}
        exercises={exercises}
        workout={workout}
        allLogs={logs}
        onSaveWorkout={onSaveWorkout}
        onUpsertLog={onUpsertLog}
        onRemoveExerciseFromWorkout={onRemoveExercise}
        onQuickCreateExercise={onQuickCreate}
      />
    );

    // Shows previous comparison for p1 (60 vs 57.5 = +2.5kg)
    expect(screen.getByText(/\+2\.5kg/i)).toBeInTheDocument();

    // Toggle muscle group "Bụng"
    fireEvent.click(screen.getByRole('button', { name: 'Bụng' }));
    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-12-17',
        muscleGroups: ['Ngực', 'Bụng'],
      })
    );

    // Toggle Minh (p2) to rest
    fireEvent.click(screen.getByRole('button', { name: /Minh: Tập/i }));
    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        memberStatus: { p1: 'workout', p2: 'rest' },
      })
    );

    // Click +2.5kg stepper for Phát (p1)
    const plusButtons = screen.getAllByRole('button', { name: '+2.5' });
    fireEvent.click(plusButtons[0]);
    expect(onUpsertLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workoutDate: '2026-12-17',
        exerciseId: 'ex1',
        profileId: 'p1',
        kg: 62.5,
      })
    );
  });

  it('collapses resting person column when memberStatus is rest', () => {
    const restWorkout: WorkoutDay = {
      ...workout,
      memberStatus: { p1: 'workout', p2: 'rest' },
    };

    render(
      <WorkoutPage
        selectedDate="2026-12-17"
        onChangeDate={vi.fn()}
        profiles={profiles}
        exercises={exercises}
        workout={restWorkout}
        allLogs={logs}
        onSaveWorkout={vi.fn()}
        onUpsertLog={vi.fn()}
        onRemoveExerciseFromWorkout={vi.fn()}
        onQuickCreateExercise={vi.fn()}
      />
    );

    expect(screen.getByText(/Nghỉ hôm nay/i)).toBeInTheDocument();
    // Only 1 "+2.5" button rendered (for p1 only, p2 is collapsed)
    expect(screen.getAllByRole('button', { name: '+2.5' })).toHaveLength(1);
  });
});
