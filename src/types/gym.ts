export type Gender = 'male' | 'female';

export type ActivityLevel = 1.2 | 1.375 | 1.55 | 1.725 | 1.9;

export interface Profile {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  updatedAt: number;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  updatedAt: number;
}

export interface WeeklyScheduleDay {
  dayOfWeek: number; // 0 (Sunday) .. 6 (Saturday)
  muscleGroups: string[];
  isRestDay: boolean;
  updatedAt: number;
}

export type MemberStatus = 'workout' | 'rest';

export type ExerciseStatus = 'pending' | 'done' | 'skipped';

export interface WorkoutDay {
  date: string; // YYYY-MM-DD
  muscleGroups: string[];
  memberStatus: Record<string, MemberStatus>;
  exerciseOrder?: string[];
  exerciseStatuses?: Record<string, ExerciseStatus>;
  durationSeconds?: number;
  timerStartedAt?: number | null;
  updatedAt: number;
}

export interface ExerciseLog {
  id: string; // ${workoutDate}_${exerciseId}_${profileId}
  workoutDate: string; // YYYY-MM-DD
  exerciseId: string;
  exerciseName: string;
  profileId: string;
  sets: number;
  reps: number;
  kg: number;
  updatedAt: number;
}

export interface ComparisonResult {
  previousLog: ExerciseLog | null;
  kgDiff: number;
  setsDiff: number;
  repsDiff: number;
  status: 'first' | 'up' | 'down' | 'same';
}
