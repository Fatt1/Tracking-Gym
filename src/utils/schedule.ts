import type { MemberStatus, WeeklyScheduleDay, WorkoutDay } from '../types/gym';

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function resolveWorkoutForDate(
  date: string,
  existingWorkout: WorkoutDay | undefined,
  weeklySchedule: WeeklyScheduleDay[],
  profileIds: string[]
): WorkoutDay {
  if (existingWorkout) {
    const memberStatus: Record<string, MemberStatus> = { ...existingWorkout.memberStatus };
    for (const id of profileIds) {
      if (!memberStatus[id]) {
        memberStatus[id] = 'workout';
      }
    }
    return {
      ...existingWorkout,
      memberStatus,
    };
  }

  const dayOfWeek = new Date(`${date}T00:00:00`).getDay();
  const template = weeklySchedule.find((d) => d.dayOfWeek === dayOfWeek);
  const isRest = template?.isRestDay ?? false;
  const defaultStatus: MemberStatus = isRest ? 'rest' : 'workout';

  const memberStatus: Record<string, MemberStatus> = {};
  for (const id of profileIds) {
    memberStatus[id] = defaultStatus;
  }

  return {
    date,
    muscleGroups: isRest ? [] : [...(template?.muscleGroups ?? [])],
    memberStatus,
    updatedAt: 0,
  };
}
