import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import {
  buildExerciseLogId,
  deleteExercise as deleteExerciseRemote,
  deleteExerciseLogsForWorkoutExercise as deleteLogsRemote,
  saveExercise as saveExerciseRemote,
  saveWeeklyScheduleDay as saveScheduleRemote,
  saveWorkoutDay as saveWorkoutRemote,
  updateWorkoutMemberStatus as updateMemberStatusRemote,
  upsertExerciseLog as upsertLogRemote,
  upsertProfile as upsertProfileRemote,
} from '../services/firestoreService';
import type {
  Exercise,
  ExerciseLog,
  MemberStatus,
  Profile,
  WeeklyScheduleDay,
  WorkoutDay,
} from '../types/gym';

const DEFAULT_PROFILES: Profile[] = [
  {
    id: 'profile_1',
    name: 'Bạn',
    gender: 'male',
    age: 25,
    heightCm: 172,
    weightKg: 68,
    activityLevel: 1.55,
    updatedAt: 0,
  },
  {
    id: 'profile_2',
    name: 'Bạn tập cùng',
    gender: 'male',
    age: 25,
    heightCm: 170,
    weightKg: 65,
    activityLevel: 1.55,
    updatedAt: 0,
  },
];

const DEFAULT_EXERCISES: Exercise[] = [
  { id: 'ex_bench', name: 'Đẩy ngực ngang (Bench Press)', muscleGroup: 'Ngực', updatedAt: 0 },
  { id: 'ex_incline', name: 'Đẩy ngực trên tạ đơn', muscleGroup: 'Ngực', updatedAt: 0 },
  { id: 'ex_lat', name: 'Kéo xô (Lat Pulldown)', muscleGroup: 'Lưng', updatedAt: 0 },
  { id: 'ex_row', name: 'Chèo tạ (Barbell Row)', muscleGroup: 'Lưng', updatedAt: 0 },
  { id: 'ex_ohp', name: 'Đẩy vai (Shoulder Press)', muscleGroup: 'Vai', updatedAt: 0 },
  { id: 'ex_squat', name: 'Squat', muscleGroup: 'Chân', updatedAt: 0 },
  { id: 'ex_crunch', name: 'Gập bụng (Crunch)', muscleGroup: 'Bụng', updatedAt: 0 },
];

const DEFAULT_WEEKLY_SCHEDULE: WeeklyScheduleDay[] = [
  { dayOfWeek: 0, muscleGroups: [], isRestDay: true, updatedAt: 0 },
  { dayOfWeek: 1, muscleGroups: ['Ngực', 'Bụng'], isRestDay: false, updatedAt: 0 },
  { dayOfWeek: 2, muscleGroups: ['Lưng', 'Tay trước'], isRestDay: false, updatedAt: 0 },
  { dayOfWeek: 3, muscleGroups: [], isRestDay: true, updatedAt: 0 },
  { dayOfWeek: 4, muscleGroups: ['Vai', 'Tay sau'], isRestDay: false, updatedAt: 0 },
  { dayOfWeek: 5, muscleGroups: ['Chân', 'Bụng'], isRestDay: false, updatedAt: 0 },
  { dayOfWeek: 6, muscleGroups: [], isRestDay: true, updatedAt: 0 },
];

export function useGymData(enabled: boolean = true) {
  const [profiles, setProfiles] = useState<Profile[]>(DEFAULT_PROFILES);
  const [exercises, setExercises] = useState<Exercise[]>(DEFAULT_EXERCISES);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleDay[]>(
    DEFAULT_WEEKLY_SCHEDULE
  );
  const [workoutsByDate, setWorkoutsByDate] = useState<Record<string, WorkoutDay>>({});
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured && enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !db || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const unsubscribers: Array<() => void> = [];
    let seeded = false;
    let initialResolved = false;

    const timeoutId = window.setTimeout(() => {
      if (!initialResolved) {
        setLoading(false);
        setError(
          'Kết nối Firestore quá lâu. Hãy kiểm tra trong Firebase Console: đã tạo Cloud Firestore Database chưa và Rules đã cho phép đọc/ghi chưa.'
        );
      }
    }, 5000);

    const handleErr = (err: Error) => {
      initialResolved = true;
      window.clearTimeout(timeoutId);
      setError(err.message);
      setLoading(false);
    };

    const unsubProfiles = onSnapshot(
      collection(db, 'profiles'),
      (snap) => {
        initialResolved = true;
        window.clearTimeout(timeoutId);
        setLoading(false);

        if (snap.empty && !seeded) {
          seeded = true;
          Promise.all([
            ...DEFAULT_PROFILES.map((p) => upsertProfileRemote(p)),
            ...DEFAULT_EXERCISES.map((e) => saveExerciseRemote(e)),
            ...DEFAULT_WEEKLY_SCHEDULE.map((d) => saveScheduleRemote(d)),
          ]).catch(handleErr);
          return;
        }
        const list = snap.docs
          .map((d) => d.data() as Profile)
          .sort((a, b) => a.id.localeCompare(b.id));
        if (list.length > 0) setProfiles(list);
      },
      handleErr
    );

    const unsubExercises = onSnapshot(
      collection(db, 'exercises'),
      (snap) => {
        setExercises(
          snap.docs
            .map((d) => d.data() as Exercise)
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      },
      handleErr
    );

    const unsubSchedule = onSnapshot(
      collection(db, 'weeklySchedule'),
      (snap) => {
        if (!snap.empty) {
          setWeeklySchedule(
            snap.docs
              .map((d) => d.data() as WeeklyScheduleDay)
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
          );
        }
      },
      handleErr
    );

    const unsubWorkouts = onSnapshot(
      collection(db, 'workouts'),
      (snap) => {
        const map: Record<string, WorkoutDay> = {};
        snap.docs.forEach((d) => {
          const w = d.data() as WorkoutDay;
          map[w.date] = w;
        });
        setWorkoutsByDate(map);
      },
      handleErr
    );

    const unsubLogs = onSnapshot(
      collection(db, 'exerciseLogs'),
      (snap) => {
        setExerciseLogs(snap.docs.map((d) => d.data() as ExerciseLog));
      },
      handleErr
    );

    unsubscribers.push(unsubProfiles, unsubExercises, unsubSchedule, unsubWorkouts, unsubLogs);
    return () => {
      window.clearTimeout(timeoutId);
      unsubscribers.forEach((u) => u());
    };
  }, [enabled]);

  const runWrite = async (fn: () => Promise<void>) => {
    try {
      setError(null);
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu');
      throw err;
    }
  };

  const handleSaveProfile = async (profile: Profile) => {
    setProfiles((prev) => prev.map((p) => (p.id === profile.id ? profile : p)));
    await runWrite(() => upsertProfileRemote(profile));
  };

  const handleSaveExercise = async (
    exercise: Omit<Exercise, 'id' | 'updatedAt'> & { id?: string }
  ): Promise<string> => {
    try {
      setError(null);
      const id = await saveExerciseRemote(exercise);
      if (!isFirebaseConfigured) {
        const next: Exercise = {
          id,
          name: exercise.name.trim(),
          muscleGroup: exercise.muscleGroup,
          updatedAt: Date.now(),
        };
        setExercises((prev) => {
          const exists = prev.some((e) => e.id === id);
          return exists ? prev.map((e) => (e.id === id ? next : e)) : [...prev, next];
        });
      }
      return id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu bài tập');
      throw err;
    }
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    if (!isFirebaseConfigured) {
      setExercises((prev) => prev.filter((e) => e.id !== exerciseId));
    }
    await runWrite(() => deleteExerciseRemote(exerciseId));
  };

  const handleSaveWeeklyScheduleDay = async (day: WeeklyScheduleDay) => {
    if (!isFirebaseConfigured) {
      setWeeklySchedule((prev) =>
        prev.map((d) => (d.dayOfWeek === day.dayOfWeek ? day : d))
      );
    }
    await runWrite(() => saveScheduleRemote(day));
  };

  const handleSaveWorkoutDay = async (workout: WorkoutDay) => {
    if (!isFirebaseConfigured) {
      setWorkoutsByDate((prev) => ({ ...prev, [workout.date]: workout }));
    }
    await runWrite(() => saveWorkoutRemote(workout));
  };

  const handleUpdateMemberStatus = async (
    workout: WorkoutDay,
    profileId: string,
    status: MemberStatus
  ) => {
    if (!isFirebaseConfigured) {
      setWorkoutsByDate((prev) => ({
        ...prev,
        [workout.date]: {
          ...workout,
          memberStatus: { ...workout.memberStatus, [profileId]: status },
          updatedAt: Date.now(),
        },
      }));
    }
    await runWrite(() =>
      updateMemberStatusRemote(workout.date, workout.muscleGroups, profileId, status)
    );
  };

  const handleUpsertExerciseLog = async (log: Omit<ExerciseLog, 'id' | 'updatedAt'>) => {
    if (!isFirebaseConfigured) {
      const id = buildExerciseLogId(log.workoutDate, log.exerciseId, log.profileId);
      const next: ExerciseLog = { ...log, id, updatedAt: Date.now() };
      setExerciseLogs((prev) => {
        const exists = prev.some((l) => l.id === id);
        return exists ? prev.map((l) => (l.id === id ? next : l)) : [...prev, next];
      });
    }
    await runWrite(() => upsertLogRemote(log));
  };

  const handleRemoveExerciseFromWorkout = async (
    workoutDate: string,
    exerciseId: string
  ) => {
    const profileIds = profiles.map((p) => p.id);
    if (!isFirebaseConfigured) {
      setExerciseLogs((prev) =>
        prev.filter(
          (l) => !(l.workoutDate === workoutDate && l.exerciseId === exerciseId)
        )
      );
    }
    await runWrite(() => deleteLogsRemote(workoutDate, exerciseId, profileIds));
  };

  return {
    profiles,
    exercises,
    weeklySchedule,
    workoutsByDate,
    exerciseLogs,
    loading,
    error,
    isFirebaseConfigured,
    saveProfile: handleSaveProfile,
    saveExercise: handleSaveExercise,
    deleteExercise: handleDeleteExercise,
    saveWeeklyScheduleDay: handleSaveWeeklyScheduleDay,
    saveWorkoutDay: handleSaveWorkoutDay,
    updateMemberStatus: handleUpdateMemberStatus,
    upsertExerciseLog: handleUpsertExerciseLog,
    removeExerciseFromWorkout: handleRemoveExerciseFromWorkout,
  };
}
