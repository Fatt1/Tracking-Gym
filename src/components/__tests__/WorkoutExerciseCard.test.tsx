import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ExerciseLog, Profile } from '../../types/gym';
import { WorkoutExerciseCard } from '../WorkoutExerciseCard';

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
];

const prevLog: ExerciseLog = {
  id: '2026-12-10_ex1_p1',
  workoutDate: '2026-12-10',
  exerciseId: 'ex1',
  exerciseName: 'Bench Press',
  profileId: 'p1',
  sets: 4,
  reps: 8,
  kg: 65,
  updatedAt: 1,
};

describe('WorkoutExerciseCard', () => {
  it('allows clearing and typing decimal weight without snapping until blur', () => {
    const onUpdateLog = vi.fn();
    render(
      <WorkoutExerciseCard
        exerciseId="ex1"
        exerciseName="Bench Press"
        muscleGroup="Ngực"
        profiles={profiles}
        memberStatus={{ p1: 'workout' }}
        logsByProfile={{
          p1: { ...prevLog, id: '2026-12-17_ex1_p1', workoutDate: '2026-12-17', kg: 60 },
        }}
        allLogs={[prevLog]}
        currentDate="2026-12-17"
        onUpdateLog={onUpdateLog}
        onRemoveExercise={vi.fn()}
      />
    );

    const kgInput = screen.getByLabelText(/Tạ \(kg\)/i) as HTMLInputElement;
    fireEvent.change(kgInput, { target: { value: '' } });
    expect(kgInput.value).toBe('');
    expect(onUpdateLog).not.toHaveBeenCalled();

    fireEvent.change(kgInput, { target: { value: '62.5' } });
    fireEvent.blur(kgInput);
    expect(onUpdateLog).toHaveBeenCalledWith('p1', { sets: 4, reps: 8, kg: 62.5 });
  });

  it('uses previousLog values as fallback when current day log is missing', () => {
    render(
      <WorkoutExerciseCard
        exerciseId="ex1"
        exerciseName="Bench Press"
        muscleGroup="Ngực"
        profiles={profiles}
        memberStatus={{ p1: 'workout' }}
        logsByProfile={{}}
        allLogs={[prevLog]}
        currentDate="2026-12-17"
        onUpdateLog={vi.fn()}
        onRemoveExercise={vi.fn()}
      />
    );

    const kgInput = screen.getByLabelText(/Tạ \(kg\)/i) as HTMLInputElement;
    expect(kgInput.value).toBe('65');
  });
});
