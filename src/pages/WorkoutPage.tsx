import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { DEFAULT_MUSCLE_GROUPS, getMuscleGroupStyle } from '../constants/muscleGroups';
import type {
  Exercise,
  ExerciseLog,
  ExerciseStatus,
  MemberStatus,
  Profile,
  WorkoutDay,
} from '../types/gym';
import { compareWithPreviousLog } from '../utils/comparison';
import { formatDateKey, formatDuration } from '../utils/schedule';
import { CopyWorkoutModal } from '../components/CopyWorkoutModal';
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

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copiedToDate, setCopiedToDate] = useState<string | null>(null);
  const isTimerRunning = Boolean(workout.timerStartedAt);

  useEffect(() => {
    if (!workout.timerStartedAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [workout.timerStartedAt]);

  const elapsedSeconds =
    (workout.durationSeconds ?? 0) +
    (workout.timerStartedAt
      ? Math.max(0, Math.floor((nowMs - workout.timerStartedAt) / 1000))
      : 0);

  const handleStartTimer = () => {
    void onSaveWorkout({
      ...workout,
      timerStartedAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  const handlePauseAndSaveTimer = () => {
    void onSaveWorkout({
      ...workout,
      durationSeconds: elapsedSeconds,
      timerStartedAt: null,
      updatedAt: Date.now(),
    });
  };

  const handleResetTimer = () => {
    void onSaveWorkout({
      ...workout,
      durationSeconds: 0,
      timerStartedAt: null,
      updatedAt: Date.now(),
    });
  };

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

    const items = Array.from(map.values());
    const order = workout.exerciseOrder ?? [];
    return items.sort((a, b) => {
      const idxA = order.indexOf(a.exerciseId);
      const idxB = order.indexOf(b.exerciseId);
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [todayLogs, workout.exerciseOrder]);

  const remainingByGroup = useMemo(() => {
    const counts = new Map<string, { remaining: number; total: number }>();
    for (const item of workoutExercises) {
      const matched = exercises.find((e) => e.id === item.exerciseId);
      const group = matched?.muscleGroup ?? 'Khác';
      const entry = counts.get(group) ?? { remaining: 0, total: 0 };
      entry.total += 1;
      const status = workout.exerciseStatuses?.[item.exerciseId] ?? 'pending';
      if (status === 'pending') {
        entry.remaining += 1;
      }
      counts.set(group, entry);
    }
    return Array.from(counts.entries());
  }, [workoutExercises, exercises, workout.exerciseStatuses]);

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

    const currentOrder = workout.exerciseOrder ?? workoutExercises.map((w) => w.exerciseId);
    const nextOrder = currentOrder.includes(ex.id)
      ? currentOrder
      : [...currentOrder, ex.id];

    await onSaveWorkout({
      ...workout,
      memberStatus: nextMemberStatus,
      exerciseOrder: nextOrder,
      exerciseStatuses: {
        ...(workout.exerciseStatuses ?? {}),
        [ex.id]: workout.exerciseStatuses?.[ex.id] ?? 'pending',
      },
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

  const handleChangeExerciseStatus = (exerciseId: string, status: ExerciseStatus) => {
    void onSaveWorkout({
      ...workout,
      exerciseStatuses: {
        ...(workout.exerciseStatuses ?? {}),
        [exerciseId]: status,
      },
      updatedAt: Date.now(),
    });
  };

  const handleMoveExercise = (index: number, direction: -1 | 1) => {
    const ids = workoutExercises.map((w) => w.exerciseId);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= ids.length) return;
    const nextOrder = [...ids];
    [nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]];
    void onSaveWorkout({
      ...workout,
      exerciseOrder: nextOrder,
      updatedAt: Date.now(),
    });
  };

  const handleConfirmCopy = async (targetDate: string) => {
    const order = workoutExercises.map((w) => w.exerciseId);
    const resetStatuses: Record<string, ExerciseStatus> = {};
    for (const id of order) {
      resetStatuses[id] = 'pending';
    }
    const nextMemberStatus: Record<string, MemberStatus> = {};
    for (const p of profiles) {
      nextMemberStatus[p.id] = 'workout';
    }

    await onSaveWorkout({
      date: targetDate,
      muscleGroups: [...workout.muscleGroups],
      memberStatus: nextMemberStatus,
      exerciseOrder: order,
      exerciseStatuses: resetStatuses,
      durationSeconds: 0,
      timerStartedAt: null,
      updatedAt: Date.now(),
    });

    await Promise.all(
      todayLogs.map((log) =>
        onUpsertLog({
          workoutDate: targetDate,
          exerciseId: log.exerciseId,
          exerciseName: log.exerciseName,
          profileId: log.profileId,
          sets: log.sets,
          reps: log.reps,
          kg: log.kg,
        })
      )
    );

    setCopiedToDate(targetDate);
  };

  return (
    <div className="space-y-3.5">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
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

        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-2">
            <Timer
              className={`h-4 w-4 ${
                isTimerRunning ? 'animate-pulse text-blue-600' : 'text-slate-500'
              }`}
            />
            <span className="font-mono text-base font-bold tracking-tight text-slate-900">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isTimerRunning ? (
              <button
                type="button"
                onClick={handlePauseAndSaveTimer}
                className="flex min-h-9 items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-white active:bg-amber-600"
              >
                <Pause className="h-3.5 w-3.5" />
                Tạm dừng & Lưu
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartTimer}
                className="flex min-h-9 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white active:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5" />
                {elapsedSeconds > 0 ? 'Tiếp tục' : 'Bắt đầu'}
              </button>
            )}

            {elapsedSeconds > 0 && (
              <button
                type="button"
                aria-label="Đặt lại thời gian"
                onClick={handleResetTimer}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}

            {(workoutExercises.length > 0 || workout.muscleGroups.length > 0) && (
              <button
                type="button"
                aria-label="Copy buổi tập"
                onClick={() => setCopyModalOpen(true)}
                className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            )}
          </div>
        </div>

        {copiedToDate && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <span>
              Đã copy sang ngày <strong>{copiedToDate.split('-').reverse().join('/')}</strong> ✓
            </span>
            <button
              type="button"
              onClick={() => {
                const target = copiedToDate;
                setCopiedToDate(null);
                onChangeDate(target);
              }}
              className="font-bold text-emerald-700 underline"
            >
              Mở ngày đó →
            </button>
          </div>
        )}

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
            const style = getMuscleGroupStyle(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleMuscleGroup(g)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                  active
                    ? style.chipActive
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${active ? 'bg-white' : style.dot}`}
                />
                {g}
              </button>
            );
          })}
        </div>

        {remainingByGroup.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
            {remainingByGroup.map(([group, { remaining }]) => {
              const style = getMuscleGroupStyle(group);
              return (
                <span
                  key={group}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    remaining > 0
                      ? style.badge
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      remaining > 0 ? style.dot : 'bg-emerald-500'
                    }`}
                  />
                  {remaining > 0 ? `${group}: còn ${remaining} bài` : `${group}: xong ✓`}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <ExerciseCombobox
        exercises={exercises}
        selectedMuscleGroups={workout.muscleGroups}
        onSelectExercise={handleSelectExercise}
        onQuickCreateExercise={onQuickCreateExercise}
      />

      <div className="space-y-3">
        {workoutExercises.map((item, idx) => {
          const matchedExercise = exercises.find((e) => e.id === item.exerciseId);
          const currentGroup = matchedExercise?.muscleGroup ?? 'Khác';
          const prevExercise = idx > 0 ? exercises.find((e) => e.id === workoutExercises[idx - 1].exerciseId) : undefined;
          const prevGroup = idx > 0 ? (prevExercise?.muscleGroup ?? 'Khác') : null;
          const showGroupDivider = currentGroup !== prevGroup;
          const style = getMuscleGroupStyle(currentGroup);

          return (
            <div key={item.exerciseId} className="space-y-2.5">
              {showGroupDivider && (
                <div className="flex items-center gap-2 pt-1">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />
                  <span className={`text-xs font-bold uppercase tracking-wider ${style.headingText}`}>
                    {currentGroup}
                  </span>
                  <div className={`h-px flex-1 border-t ${style.divider}`} />
                </div>
              )}

              <WorkoutExerciseCard
                exerciseId={item.exerciseId}
                exerciseName={matchedExercise?.name ?? item.exerciseName}
                muscleGroup={matchedExercise?.muscleGroup}
                profiles={profiles}
                memberStatus={workout.memberStatus}
                logsByProfile={item.logsByProfile}
                allLogs={allLogs}
                currentDate={selectedDate}
                status={workout.exerciseStatuses?.[item.exerciseId] ?? 'pending'}
                canMoveUp={idx > 0}
                canMoveDown={idx < workoutExercises.length - 1}
                onChangeStatus={(status) =>
                  handleChangeExerciseStatus(item.exerciseId, status)
                }
                onMoveUp={() => handleMoveExercise(idx, -1)}
                onMoveDown={() => handleMoveExercise(idx, 1)}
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
            </div>
          );
        })}

        {workoutExercises.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-500">
            Chọn bài tập từ ô tìm kiếm phía trên để bắt đầu ghi tạ cho buổi hôm nay.
          </div>
        )}
      </div>

      <CopyWorkoutModal
        isOpen={copyModalOpen}
        sourceDate={selectedDate}
        onClose={() => setCopyModalOpen(false)}
        onConfirmCopy={handleConfirmCopy}
      />
    </div>
  );
}
