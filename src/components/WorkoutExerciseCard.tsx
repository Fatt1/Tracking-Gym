import { Trash2 } from 'lucide-react';
import type { ExerciseLog, MemberStatus, Profile } from '../types/gym';
import { compareWithPreviousLog } from '../utils/comparison';

interface WorkoutExerciseCardProps {
  exerciseId: string;
  exerciseName: string;
  muscleGroup?: string;
  profiles: Profile[];
  memberStatus: Record<string, MemberStatus>;
  logsByProfile: Record<string, ExerciseLog | undefined>;
  allLogs: ExerciseLog[];
  currentDate: string;
  onUpdateLog: (
    profileId: string,
    next: { sets: number; reps: number; kg: number }
  ) => void;
  onRemoveExercise: () => void;
}

export function WorkoutExerciseCard({
  exerciseId,
  exerciseName,
  muscleGroup,
  profiles,
  memberStatus,
  logsByProfile,
  allLogs,
  currentDate,
  onUpdateLog,
  onRemoveExercise,
}: WorkoutExerciseCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-slate-900">{exerciseName}</h3>
          {muscleGroup && (
            <span className="mt-0.5 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
              {muscleGroup}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={`Xóa bài ${exerciseName}`}
          onClick={onRemoveExercise}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {profiles.map((profile) => {
          const isRest = memberStatus[profile.id] === 'rest';
          const log = logsByProfile[profile.id];
          const currentValues = {
            sets: log?.sets ?? 3,
            reps: log?.reps ?? 10,
            kg: log?.kg ?? 20,
          };

          if (isRest) {
            return (
              <div
                key={profile.id}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center"
              >
                <p className="text-xs font-semibold text-slate-500">{profile.name}</p>
                <span className="mt-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  😴 Nghỉ hôm nay
                </span>
              </div>
            );
          }

          const comparison = compareWithPreviousLog(
            currentValues,
            allLogs,
            exerciseId,
            profile.id,
            currentDate
          );

          const adjustKg = (delta: number) => {
            const nextKg = Math.max(0, Number((currentValues.kg + delta).toFixed(2)));
            onUpdateLog(profile.id, { ...currentValues, kg: nextKg });
          };

          return (
            <div
              key={profile.id}
              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
            >
              <div className="flex items-center justify-between">
                <p className="truncate text-xs font-bold text-slate-800">{profile.name}</p>
              </div>

              <p className="truncate text-[11px] text-slate-500">
                {comparison.previousLog
                  ? `Trước: ${comparison.previousLog.sets}×${comparison.previousLog.reps} @ ${comparison.previousLog.kg}kg`
                  : 'Lần đầu tập bài này'}
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="block text-[10px] font-medium text-slate-500">Set</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={currentValues.sets}
                    onChange={(e) =>
                      onUpdateLog(profile.id, {
                        ...currentValues,
                        sets: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-center text-sm font-semibold"
                  />
                </label>

                <label className="block">
                  <span className="block text-[10px] font-medium text-slate-500">Rep</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={currentValues.reps}
                    onChange={(e) =>
                      onUpdateLog(profile.id, {
                        ...currentValues,
                        reps: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-center text-sm font-semibold"
                  />
                </label>
              </div>

              <div>
                <span className="block text-[10px] font-medium text-slate-500">Tạ (kg)</span>
                <div className="mt-0.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustKg(-2.5)}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 active:bg-slate-100"
                  >
                    -2.5
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    min={0}
                    value={currentValues.kg}
                    onChange={(e) =>
                      onUpdateLog(profile.id, {
                        ...currentValues,
                        kg: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="min-h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-1 text-center text-sm font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => adjustKg(2.5)}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 active:bg-blue-100"
                  >
                    +2.5
                  </button>
                </div>
              </div>

              {comparison.status !== 'first' && (
                <p
                  className={`text-[11px] font-semibold ${
                    comparison.status === 'up'
                      ? 'text-emerald-600'
                      : comparison.status === 'down'
                        ? 'text-rose-600'
                        : 'text-slate-500'
                  }`}
                >
                  {comparison.status === 'up' && `+${comparison.kgDiff}kg so với trước`}
                  {comparison.status === 'down' && `${comparison.kgDiff}kg so với trước`}
                  {comparison.status === 'same' && 'Bằng buổi trước'}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
