import { X } from 'lucide-react';
import { DEFAULT_MUSCLE_GROUPS } from '../constants/muscleGroups';
import type { WeeklyScheduleDay } from '../types/gym';

interface WeeklyScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  weeklySchedule: WeeklyScheduleDay[];
  onSaveDay: (day: WeeklyScheduleDay) => Promise<void>;
}

const ORDERED_DAYS: Array<{ dayOfWeek: number; label: string }> = [
  { dayOfWeek: 1, label: 'Thứ 2' },
  { dayOfWeek: 2, label: 'Thứ 3' },
  { dayOfWeek: 3, label: 'Thứ 4' },
  { dayOfWeek: 4, label: 'Thứ 5' },
  { dayOfWeek: 5, label: 'Thứ 6' },
  { dayOfWeek: 6, label: 'Thứ 7' },
  { dayOfWeek: 0, label: 'Chủ Nhật' },
];

export function WeeklyScheduleModal({
  isOpen,
  onClose,
  weeklySchedule,
  onSaveDay,
}: WeeklyScheduleModalProps) {
  if (!isOpen) return null;

  const getDay = (dayOfWeek: number): WeeklyScheduleDay =>
    weeklySchedule.find((d) => d.dayOfWeek === dayOfWeek) ?? {
      dayOfWeek,
      muscleGroups: [],
      isRestDay: false,
      updatedAt: 0,
    };

  const toggleRest = (day: WeeklyScheduleDay) => {
    void onSaveDay({
      ...day,
      isRestDay: !day.isRestDay,
      updatedAt: Date.now(),
    });
  };

  const toggleMuscle = (day: WeeklyScheduleDay, group: string) => {
    const exists = day.muscleGroups.includes(group);
    const nextGroups = exists
      ? day.muscleGroups.filter((g) => g !== group)
      : [...day.muscleGroups, group];
    void onSaveDay({
      ...day,
      isRestDay: false,
      muscleGroups: nextGroups,
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-4 shadow-xl sm:rounded-3xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Lịch tập mẫu theo tuần</h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          {ORDERED_DAYS.map(({ dayOfWeek, label }) => {
            const day = getDay(dayOfWeek);
            return (
              <div
                key={dayOfWeek}
                className="rounded-2xl border border-slate-200 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">{label}</span>
                  <button
                    type="button"
                    onClick={() => toggleRest(day)}
                    className={`min-h-9 rounded-xl px-3 text-xs font-semibold ${
                      day.isRestDay
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {day.isRestDay ? '😴 Ngày nghỉ' : '🏋️ Ngày tập'}
                  </button>
                </div>

                {!day.isRestDay && (
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_MUSCLE_GROUPS.map((g) => {
                      const active = day.muscleGroups.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => toggleMuscle(day, g)}
                          className={`min-h-8 rounded-full px-2.5 text-xs font-medium ${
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
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
