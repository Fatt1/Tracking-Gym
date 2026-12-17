import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  Exercise,
  ExerciseLog,
  Profile,
  WeeklyScheduleDay,
  WorkoutDay,
} from '../types/gym';

export function buildExerciseLogId(
  workoutDate: string,
  exerciseId: string,
  profileId: string
): string {
  return `${workoutDate}_${exerciseId}_${profileId}`;
}

export async function upsertProfile(profile: Profile): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'profiles', profile.id),
    { ...profile, updatedAt: Date.now() },
    { merge: true }
  );
}

export async function saveExercise(
  exercise: Omit<Exercise, 'id' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = exercise.id ?? (db ? doc(collection(db, 'exercises')).id : `ex_${Date.now()}`);
  if (!db) return id;
  await setDoc(
    doc(db, 'exercises', id),
    {
      id,
      name: exercise.name.trim(),
      muscleGroup: exercise.muscleGroup,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
  return id;
}

export async function deleteExercise(exerciseId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'exercises', exerciseId));
}

export async function saveWeeklyScheduleDay(day: WeeklyScheduleDay): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'weeklySchedule', String(day.dayOfWeek)),
    { ...day, updatedAt: Date.now() },
    { merge: true }
  );
}

export async function saveWorkoutDay(workout: WorkoutDay): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'workouts', workout.date),
    { ...workout, updatedAt: Date.now() },
    { merge: true }
  );
}

export async function updateWorkoutMemberStatus(
  date: string,
  muscleGroups: string[],
  profileId: string,
  status: 'workout' | 'rest'
): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'workouts', date),
    {
      date,
      muscleGroups,
      memberStatus: { [profileId]: status },
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export async function upsertExerciseLog(
  log: Omit<ExerciseLog, 'id' | 'updatedAt'>
): Promise<void> {
  const id = buildExerciseLogId(log.workoutDate, log.exerciseId, log.profileId);
  if (!db) return;
  await setDoc(
    doc(db, 'exerciseLogs', id),
    {
      ...log,
      id,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export async function deleteExerciseLogsForWorkoutExercise(
  workoutDate: string,
  exerciseId: string,
  profileIds: string[]
): Promise<void> {
  const firestore = db;
  if (!firestore) return;
  await Promise.all(
    profileIds.map((profileId) =>
      deleteDoc(
        doc(firestore, 'exerciseLogs', buildExerciseLogId(workoutDate, exerciseId, profileId))
      )
    )
  );
}
