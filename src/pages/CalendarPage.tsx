import { useMemo, useState } from 'react';
import { CalendarCog, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ExerciseLog, Profile, WeeklyScheduleDay, WorkoutDay } from '../types/gym';
import { formatDateKey, resolveWorkoutForDate } from '../utils/schedule';
import { WeeklyScheduleModal } from '../components/WeeklyScheduleModal';

interface CalendarPageProps {
  profiles: Profile[];
  workoutsByDate: Record<string, WorkoutDay>;
  weeklySchedule: WeeklyScheduleDay[];
  exerciseLogs: ExerciseLog[];
  initialMonth?: Date;
  initialSelectedDate?: string;
  onSelectDateToEdit: (date: string) => void;
  onSaveWeeklyScheduleDay: (day: WeeklyScheduleDay) => Promise<void>;
}

const HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function CalendarPage({
  profiles,
  workoutsByDate,
  weeklySchedule,
  exerciseLogs,
  initialMonth,
  initialSelectedDate,
  onSelectDateToEdit,
  onSaveWeeklyScheduleDay,
}: CalendarPageProps) {
  const todayKey = formatDateKey(new Date());
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const base = initialMonth ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(initialSelectedDate ?? todayKey);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const profileIds = useMemo(() => profiles.map((p) => p.id), [profiles]);

  const calendarCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<string | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(formatDateKey(new Date(year, month, d)));
    }
    return cells;
  }, [monthCursor]);

  const getDayBadgeStyle = (dateKey: string) => {
    const saved = workoutsByDate[dateKey];
    const hasLogs = exerciseLogs.some((l) => l.workoutDate === dateKey);
    const resolved = resolveWorkoutForDate(dateKey, saved, weeklySchedule, profileIds);
    const activeCount = profileIds.filter(
      (id) => resolved.memberStatus[id] === 'workout'
    ).length;

    if (saved || hasLogs) {
      if (activeCount === profileIds.length && activeCount > 0) {
        return 'bg-emerald-100 text-emerald-900 font-semibold';
      }
      if (activeCount > 0) {
        return 'bg-amber-100 text-amber-900 font-semibold';
      }
      return 'bg-slate-200 text-slate-600';
    }

    // Scheduled future / unlogged day
    if (activeCount > 0 && resolved.muscleGroups.length > 0) {
      return 'border border-dashed border-blue-300 text-slate-700';
    }
    return 'text-slate-500';
  };

  const selectedWorkout = resolveWorkoutForDate(
    selectedDate,
    workoutsByDate[selectedDate],
    weeklySchedule,
    profileIds
  );
  const selectedLogs = exerciseLogs.filter((l) => l.workoutDate === selectedDate);

  const groupedLogs = useMemo(() => {
    const map = new Map<string, { exerciseId: string; name: string; items: ExerciseLog[] }>();
    for (const log of selectedLogs) {
      if (!map.has(log.exerciseId)) {
        map.set(log.exerciseId, {
          exerciseId: log.exerciseId,
          name: log.exerciseName,
          items: [],
        });
      }
      map.get(log.exerciseId)!.items.push(log);
    }
    return Array.from(map.values());
  }, [selectedLogs]);

  const savedDuration = selectedWorkout.durationSeconds ?? 0;
  const durationMinutes = Math.round(savedDuration / 60);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Tháng trước"
            onClick={() =>
              setMonthCursor(
                new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
              )
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">
            Tháng {monthCursor.getMonth() + 1}/{monthCursor.getFullYear()}
          </span>
          <button
            type="button"
            aria-label="Tháng sau"
            onClick={() =>
              setMonthCursor(
                new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
              )
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setScheduleOpen(true)}
          className="flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
        >
          <CalendarCog className="h-4 w-4" />
          Lịch tuần
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-slate-400">
          {HEADERS.map((h) => (
            <div key={h}>{h}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((dateKey, idx) => {
            if (!dateKey) return <div key={`empty-${idx}`} />;
            const dayNum = Number(dateKey.split('-')[2]);
            const isSelected = dateKey === selectedDate;
            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className={`flex h-10 items-center justify-center rounded-xl text-xs transition ${getDayBadgeStyle(
                  dateKey
                )} ${isSelected ? 'ring-2 ring-blue-600 ring-offset-1' : ''}`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Cả 2 tập
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> 1 người tập
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Nghỉ
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-blue-400" />{' '}
            Theo lịch
          </span>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Ngày {selectedDate.split('-').reverse().join('/')}
            </p>
            <p className="text-xs text-slate-500">
              {selectedWorkout.muscleGroups.length > 0
                ? selectedWorkout.muscleGroups.join(', ')
                : 'Chưa chọn nhóm cơ / Ngày nghỉ'}
            </p>
            {savedDuration > 0 && (
              <p className="mt-0.5 text-xs font-medium text-blue-600">
                ⏱️ Thời gian tập: {durationMinutes > 0 ? `${durationMinutes} phút` : `${savedDuration} giây`}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectDateToEdit(selectedDate)}
            className="min-h-10 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white"
          >
            Mở buổi tập ngày này
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => {
            const isRest = selectedWorkout.memberStatus[p.id] === 'rest';
            return (
              <span
                key={p.id}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  isRest
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {p.name}: {isRest ? 'Nghỉ' : 'Tập'}
              </span>
            );
          })}
        </div>

        {groupedLogs.length > 0 ? (
          <div className="space-y-2 border-t border-slate-100 pt-2.5">
            {groupedLogs.map((group) => {
              const status = selectedWorkout.exerciseStatuses?.[group.exerciseId];
              return (
                <div key={group.exerciseId} className="text-xs">
                  <p className="font-semibold text-slate-800">
                    {group.name}
                    {status === 'done' && (
                      <span className="ml-1.5 text-emerald-600">✓ Hoàn thành</span>
                    )}
                    {status === 'skipped' && (
                      <span className="ml-1.5 text-amber-600">⏭ Bỏ qua</span>
                    )}
                  </p>
                  <div className="mt-0.5 flex flex-wrap gap-2 text-slate-600">
                    {group.items.map((item) => {
                      const pName =
                        profiles.find((p) => p.id === item.profileId)?.name ?? item.profileId;
                      return (
                        <span key={item.id}>
                          {pName}: {item.sets}×{item.reps} @ {item.kg}kg
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Chưa có bài tập nào được ghi trong ngày này.</p>
        )}
      </div>

      <WeeklyScheduleModal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        weeklySchedule={weeklySchedule}
        onSaveDay={onSaveWeeklyScheduleDay}
      />
    </div>
  );
}
