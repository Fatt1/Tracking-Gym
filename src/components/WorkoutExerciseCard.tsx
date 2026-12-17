import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { getMuscleGroupStyle } from '../constants/muscleGroups';
import type { ExerciseLog, ExerciseStatus, MemberStatus, Profile } from '../types/gym';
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
  status?: ExerciseStatus;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onChangeStatus?: (status: ExerciseStatus) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onUpdateLog: (
    profileId: string,
    next: { sets: number; reps: number; kg: number }
  ) => void;
  onRemoveExercise: () => void;
}

interface MemberLogColumnProps {
  profile: Profile;
  exerciseId: string;
  log: ExerciseLog | undefined;
  allLogs: ExerciseLog[];
  currentDate: string;
  onUpdateLog: (
    profileId: string,
    next: { sets: number; reps: number; kg: number }
  ) => void;
}

function MemberLogColumn({
  profile,
  exerciseId,
  log,
  allLogs,
  currentDate,
  onUpdateLog,
}: MemberLogColumnProps) {
  const initialComparison = compareWithPreviousLog(
    { sets: 3, reps: 10, kg: 20 },
    allLogs,
    exerciseId,
    profile.id,
    currentDate
  );

  const resolvedSets = log?.sets ?? initialComparison.previousLog?.sets ?? 3;
  const resolvedReps = log?.reps ?? initialComparison.previousLog?.reps ?? 10;
  const resolvedKg = log?.kg ?? initialComparison.previousLog?.kg ?? 20;

  const [setsDraft, setSetsDraft] = useState(String(resolvedSets));
  const [repsDraft, setRepsDraft] = useState(String(resolvedReps));
  const [kgDraft, setKgDraft] = useState(String(resolvedKg));
  const [focusedField, setFocusedField] = useState<'sets' | 'reps' | 'kg' | null>(null);

  useEffect(() => {
    if (focusedField !== 'sets') setSetsDraft(String(resolvedSets));
  }, [resolvedSets, focusedField]);

  useEffect(() => {
    if (focusedField !== 'reps') setRepsDraft(String(resolvedReps));
  }, [resolvedReps, focusedField]);

  useEffect(() => {
    if (focusedField !== 'kg') setKgDraft(String(resolvedKg));
  }, [resolvedKg, focusedField]);

  const parsePositiveInt = (raw: string, fallback: number) => {
    const n = Math.floor(Number(raw));
    return Number.isFinite(n) && n >= 1 ? n : fallback;
  };

  const parseNonNegativeFloat = (raw: string, fallback: number) => {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : fallback;
  };

  const flushDrafts = (overrides?: Partial<{ sets: number; reps: number; kg: number }>) => {
    const next = {
      sets: overrides?.sets ?? parsePositiveInt(setsDraft, resolvedSets),
      reps: overrides?.reps ?? parsePositiveInt(repsDraft, resolvedReps),
      kg: overrides?.kg ?? parseNonNegativeFloat(kgDraft, resolvedKg),
    };
    setSetsDraft(String(next.sets));
    setRepsDraft(String(next.reps));
    setKgDraft(String(next.kg));
    onUpdateLog(profile.id, next);
  };

  const adjustKg = (delta: number) => {
    const baseKg = parseNonNegativeFloat(kgDraft, resolvedKg);
    const nextKg = Math.max(0, Number((baseKg + delta).toFixed(2)));
    flushDrafts({ kg: nextKg });
  };

  const comparison = compareWithPreviousLog(
    {
      sets: parsePositiveInt(setsDraft, resolvedSets),
      reps: parsePositiveInt(repsDraft, resolvedReps),
      kg: parseNonNegativeFloat(kgDraft, resolvedKg),
    },
    allLogs,
    exerciseId,
    profile.id,
    currentDate
  );

  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
      <p className="truncate text-xs font-bold text-slate-800">{profile.name}</p>

      <p className="text-[11px] leading-tight text-slate-500">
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
            value={setsDraft}
            onFocus={() => setFocusedField('sets')}
            onChange={(e) => setSetsDraft(e.target.value)}
            onBlur={() => {
              setFocusedField(null);
              flushDrafts();
            }}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-1.5 text-center text-sm font-semibold"
          />
        </label>

        <label className="block">
          <span className="block text-[10px] font-medium text-slate-500">Rep</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={repsDraft}
            onFocus={() => setFocusedField('reps')}
            onChange={(e) => setRepsDraft(e.target.value)}
            onBlur={() => {
              setFocusedField(null);
              flushDrafts();
            }}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-1.5 text-center text-sm font-semibold"
          />
        </label>
      </div>

      <div className="space-y-1">
        <label className="block">
          <span className="block text-[10px] font-medium text-slate-500">
            Tạ (kg) <span className="sr-only">{profile.name}</span>
          </span>
          <input
            type="number"
            step="0.5"
            inputMode="decimal"
            min={0}
            value={kgDraft}
            onFocus={() => setFocusedField('kg')}
            onChange={(e) => setKgDraft(e.target.value)}
            onBlur={() => {
              setFocusedField(null);
              flushDrafts();
            }}
            className="mt-0.5 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-center text-sm font-bold text-slate-900"
          />
        </label>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => adjustKg(-2.5)}
            className="flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 active:bg-slate-100"
          >
            -2.5
          </button>
          <button
            type="button"
            onClick={() => adjustKg(2.5)}
            className="flex min-h-10 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 active:bg-blue-100"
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
}

const STATUS_OPTIONS: Array<{ value: ExerciseStatus; label: string; activeClass: string }> = [
  { value: 'pending', label: 'Chưa tập', activeClass: 'bg-slate-800 text-white border-slate-800' },
  { value: 'done', label: 'Hoàn thành', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'skipped', label: 'Bỏ qua', activeClass: 'bg-amber-500 text-white border-amber-500' },
];

export function WorkoutExerciseCard({
  exerciseId,
  exerciseName,
  muscleGroup,
  profiles,
  memberStatus,
  logsByProfile,
  allLogs,
  currentDate,
  status = 'pending',
  canMoveUp = false,
  canMoveDown = false,
  onChangeStatus,
  onMoveUp,
  onMoveDown,
  onUpdateLog,
  onRemoveExercise,
}: WorkoutExerciseCardProps) {
  const groupStyle = getMuscleGroupStyle(muscleGroup);
  const cardBorder =
    status === 'done'
      ? 'border-emerald-300 bg-emerald-50/20'
      : status === 'skipped'
        ? 'border-slate-200 bg-slate-50 opacity-75'
        : 'border-slate-200 bg-white';

  return (
    <div
      className={`rounded-2xl border ${groupStyle.cardBorderLeft} p-3.5 shadow-xs transition ${cardBorder}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className={`truncate text-sm font-bold text-slate-900 ${
              status === 'skipped' ? 'line-through text-slate-500' : ''
            }`}
          >
            {exerciseName}
          </h3>
          {muscleGroup && (
            <span
              className={`mt-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${groupStyle.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${groupStyle.dot}`} />
              {muscleGroup}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {onMoveUp && (
            <button
              type="button"
              aria-label={`Chuyển ${exerciseName} lên`}
              disabled={!canMoveUp}
              onClick={onMoveUp}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              aria-label={`Chuyển ${exerciseName} xuống`}
              disabled={!canMoveDown}
              onClick={onMoveDown}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={`Xóa bài ${exerciseName}`}
            onClick={onRemoveExercise}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {onChangeStatus && (
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeStatus(opt.value)}
                className={`min-h-8 rounded-lg border px-2 text-[11px] font-semibold transition ${
                  active
                    ? opt.activeClass
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {profiles.map((profile) => {
          const isRest = memberStatus[profile.id] === 'rest';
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

          return (
            <MemberLogColumn
              key={profile.id}
              profile={profile}
              exerciseId={exerciseId}
              log={logsByProfile[profile.id]}
              allLogs={allLogs}
              currentDate={currentDate}
              onUpdateLog={onUpdateLog}
            />
          );
        })}
      </div>
    </div>
  );
}
