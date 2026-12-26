import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  { id: 'ex2', name: 'Incline Press', muscleGroup: 'Ngực', updatedAt: 1 },
];

const workout: WorkoutDay = {
  date: '2026-12-17',
  muscleGroups: ['Ngực'],
  memberStatus: { p1: 'workout', p2: 'workout' },
  exerciseOrder: ['ex1', 'ex2'],
  exerciseStatuses: { ex1: 'pending', ex2: 'pending' },
  durationSeconds: 120,
  timerStartedAt: null,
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
  {
    id: '2026-12-17_ex2_p1',
    workoutDate: '2026-12-17',
    exerciseId: 'ex2',
    exerciseName: 'Incline Press',
    profileId: 'p1',
    sets: 3,
    reps: 10,
    kg: 50,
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

    expect(screen.getAllByText(/Nghỉ hôm nay/i)).toHaveLength(2);
    // Only 1 "+2.5" button per exercise rendered (for p1 only, p2 is collapsed) -> 2 exercises = 2 buttons
    expect(screen.getAllByRole('button', { name: '+2.5' })).toHaveLength(2);
  });

  it('updates exercise status, reorders exercises, and starts/pauses workout timer', () => {
    const onSaveWorkout = vi.fn().mockResolvedValue(undefined);

    render(
      <WorkoutPage
        selectedDate="2026-12-17"
        onChangeDate={vi.fn()}
        profiles={profiles}
        exercises={exercises}
        workout={workout}
        allLogs={logs}
        onSaveWorkout={onSaveWorkout}
        onUpsertLog={vi.fn()}
        onRemoveExerciseFromWorkout={vi.fn()}
        onQuickCreateExercise={vi.fn()}
      />
    );

    // Timer displays 00:02:00 (120s) and starts on click
    expect(screen.getByText('00:02:00')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục|Bắt đầu/i }));
    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        timerStartedAt: expect.any(Number),
      })
    );

    // Mark first exercise as "Hoàn thành"
    const doneButtons = screen.getAllByRole('button', { name: 'Hoàn thành' });
    fireEvent.click(doneButtons[0]);
    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        exerciseStatuses: expect.objectContaining({ ex1: 'done' }),
      })
    );

    // Move first exercise down
    fireEvent.click(screen.getByRole('button', { name: /Chuyển Bench Press xuống/i }));
    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        exerciseOrder: ['ex2', 'ex1'],
      })
    );
  });

  it('shows remaining exercise count per muscle group', () => {
    const partialWorkout: WorkoutDay = {
      ...workout,
      exerciseStatuses: { ex1: 'pending', ex2: 'done' },
    };

    render(
      <WorkoutPage
        selectedDate="2026-12-17"
        onChangeDate={vi.fn()}
        profiles={profiles}
        exercises={exercises}
        workout={partialWorkout}
        allLogs={logs}
        onSaveWorkout={vi.fn()}
        onUpsertLog={vi.fn()}
        onRemoveExerciseFromWorkout={vi.fn()}
        onQuickCreateExercise={vi.fn()}
      />
    );

    // ex1 is pending (Ngực), ex2 is done (Ngực) -> 1 remaining for Ngực
    expect(screen.getByText(/Ngực: còn 1 bài/i)).toBeInTheDocument();
  });

  it('copies current workout exercises, muscle groups, and logs to another date', async () => {
    const onSaveWorkout = vi.fn().mockResolvedValue(undefined);
    const onUpsertLog = vi.fn().mockResolvedValue(undefined);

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
        onRemoveExerciseFromWorkout={vi.fn()}
        onQuickCreateExercise={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Copy buổi tập/i }));

    const dateInput = screen.getByLabelText(/Chọn ngày muốn copy tới/i);
    fireEvent.change(dateInput, { target: { value: '2026-12-24' } });

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận copy/i }));

    expect(onSaveWorkout).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-12-24',
        muscleGroups: ['Ngực'],
        exerciseOrder: ['ex1', 'ex2'],
        exerciseStatuses: { ex1: 'pending', ex2: 'pending' },
        durationSeconds: 0,
        timerStartedAt: null,
      })
    );

    await waitFor(() => {
      expect(onUpsertLog).toHaveBeenCalledWith(
        expect.objectContaining({
          workoutDate: '2026-12-24',
          exerciseId: 'ex1',
          profileId: 'p1',
          sets: 3,
          reps: 10,
          kg: 60,
        })
      );
    });
  });
});
