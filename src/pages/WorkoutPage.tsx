import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DEFAULT_MUSCLE_GROUPS } from '../constants/muscleGroups';
import type { Exercise, ExerciseLog, Profile, WorkoutDay } from '../types/gym';
import { compareWithPreviousLog } from '../utils/comparison';
import { formatDateKey } from '../utils/schedule';
import { ExerciseCombobox } from '../components/ExerciseCombobox';
import { WorkoutExerciseCard } from '../components/WorkoutExerciseCard';

interface WorkoutPageProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
  profiles: Profile[];
  exercises: Exercise[];
  workout: WorkoutDay;
  allLogs: ExerciseLog[];
  onSaveWorkout: (workout: WorkoutDay) => Promise<void>;
  onUpsertLog: (log: Omit<ExerciseLog, 'id' | 'updatedAt'>) => Promise<void>;
  onRemoveExerciseFromWorkout: (workoutDate: string, exerciseId: string) => Promise<void>;
  onQuickCreateExercise: (name: string, muscleGroup: string) => Promise<string>;
}

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function WorkoutPage({
  selectedDate,
  onChangeDate,
  profiles,
  exercises,
  workout,
  allLogs,
  onSaveWorkout,
  onUpsertLog,
  onRemoveExerciseFromWorkout,
  onQuickCreateExercise,
}: WorkoutPageProps) {
  const todayKey = formatDateKey(new Date());
  const dateObj = new Date(`${selectedDate}T00:00:00`);
  const weekday = WEEKDAY_LABELS[dateObj.getDay()];

  const shiftDate = (days: number) => {
    const next = new Date(dateObj);
    next.setDate(next.getDate() + days);
    onChangeDate(formatDateKey(next));
  };

  const toggleMuscleGroup = (group: string) => {
    const exists = workout.muscleGroups.includes(group);
    const nextGroups = exists
      ? workout.muscleGroups.filter((g) => g !== group)
      : [...workout.muscleGroups, group];
    void onSaveWorkout({
      ...workout,
      muscleGroups: nextGroups,
      updatedAt: Date.now(),
    });
  };

  const toggleMemberStatus = (profileId: string) => {
    const currentStatus = workout.memberStatus[profileId] ?? 'workout';
    const nextStatus = currentStatus === 'workout' ? 'rest' : 'workout';
    void onSaveWorkout({
      ...workout,
      memberStatus: {
        ...workout.memberStatus,
        [profileId]: nextStatus,
      },
      updatedAt: Date.now(),
    });
  };

  const todayLogs = useMemo(
    () => allLogs.filter((l) => l.workoutDate === selectedDate),
    [allLogs, selectedDate]
  );

  const workoutExercises = useMemo(() => {
    const map = new Map<
      string,
      { exerciseId: string; exerciseName: string; logsByProfile: Record<string, ExerciseLog> }
    >();
    for (const log of todayLogs) {
      if (!map.has(log.exerciseId)) {
        map.set(log.exerciseId, {
          exerciseId: log.exerciseId,
          exerciseName: log.exerciseName,
          logsByProfile: {},
        });
      }
      map.get(log.exerciseId)!.logsByProfile[log.profileId] = log;
    }
    return Array.from(map.values());
  }, [todayLogs]);

  const handleSelectExercise = async (ex: Exercise) => {
    const activeProfiles = profiles.filter(
      (p) => (workout.memberStatus[p.id] ?? 'workout') === 'workout'
    );
    const allWereResting = activeProfiles.length === 0;
    const targetProfiles = allWereResting ? profiles : activeProfiles;

    const nextMemberStatus = { ...workout.memberStatus };
    if (allWereResting) {
      profiles.forEach((p) => {
        nextMemberStatus[p.id] = 'workout';
      });
    }

    await onSaveWorkout({
      ...workout,
      memberStatus: nextMemberStatus,
      updatedAt: Date.now(),
    });

    for (const p of targetProfiles) {
      const alreadyExists = todayLogs.some(
        (l) => l.exerciseId === ex.id && l.profileId === p.id
      );
      if (alreadyExists) continue;

      const prev = compareWithPreviousLog(
        { sets: 3, reps: 10, kg: 20 },
        allLogs,
        ex.id,
        p.id,
        selectedDate
      ).previousLog;

      await onUpsertLog({
        workoutDate: selectedDate,
        exerciseId: ex.id,
        exerciseName: ex.name,
        profileId: p.id,
        sets: prev?.sets ?? 3,
        reps: prev?.reps ?? 10,
        kg: prev?.kg ?? 20,
      });
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Ngày trước"
            onClick={() => shiftDate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="text-center">
            <p className="text-sm font-bold text-slate-900">
              {weekday}, {selectedDate.split('-').reverse().join('/')}
            </p>
            {selectedDate !== todayKey && (
              <button
                type="button"
                onClick={() => onChangeDate(todayKey)}
                className="text-xs font-medium text-blue-600"
              >
                Về hôm nay
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label="Ngày sau"
            onClick={() => shiftDate(1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 active:bg-slate-100"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {profiles.map((p) => {
            const isRest = workout.memberStatus[p.id] === 'rest';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleMemberStatus(p.id)}
                className={`min-h-11 rounded-xl border px-2.5 text-xs font-semibold transition ${
                  isRest
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {p.name}: {isRest ? 'Nghỉ' : 'Tập'}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_MUSCLE_GROUPS.map((g) => {
            const active = workout.muscleGroups.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleMuscleGroup(g)}
                className={`min-h-8 rounded-full px-3 text-xs font-medium transition ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      <ExerciseCombobox
        exercises={exercises}
        selectedMuscleGroups={workout.muscleGroups}
        onSelectExercise={handleSelectExercise}
        onQuickCreateExercise={onQuickCreateExercise}
      />

      <div className="space-y-3">
        {workoutExercises.map((item) => {
          const matchedExercise = exercises.find((e) => e.id === item.exerciseId);
          return (
            <WorkoutExerciseCard
              key={item.exerciseId}
              exerciseId={item.exerciseId}
              exerciseName={matchedExercise?.name ?? item.exerciseName}
              muscleGroup={matchedExercise?.muscleGroup}
              profiles={profiles}
              memberStatus={workout.memberStatus}
              logsByProfile={item.logsByProfile}
              allLogs={allLogs}
              currentDate={selectedDate}
              onUpdateLog={(profileId, next) =>
                void onUpsertLog({
                  workoutDate: selectedDate,
                  exerciseId: item.exerciseId,
                  exerciseName: matchedExercise?.name ?? item.exerciseName,
                  profileId,
                  ...next,
                })
              }
              onRemoveExercise={() =>
                void onRemoveExerciseFromWorkout(selectedDate, item.exerciseId)
              }
            />
          );
        })}

        {workoutExercises.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-500">
            Chọn bài tập từ ô tìm kiếm phía trên để bắt đầu ghi tạ cho buổi hôm nay.
          </div>
        )}
      </div>
    </div>
  );
}
