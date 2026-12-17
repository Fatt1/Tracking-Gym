import type { ComparisonResult, ExerciseLog } from '../types/gym';

export function compareWithPreviousLog(
  current: { sets: number; reps: number; kg: number },
  allLogs: ExerciseLog[],
  exerciseId: string,
  profileId: string,
  currentDate: string
): ComparisonResult {
  const previousLogs = allLogs
    .filter(
      (log) =>
        log.exerciseId === exerciseId &&
        log.profileId === profileId &&
        log.workoutDate < currentDate
    )
    .sort((a, b) => b.workoutDate.localeCompare(a.workoutDate));

  const previousLog = previousLogs[0] ?? null;
  if (!previousLog) {
    return {
      previousLog: null,
      kgDiff: 0,
      setsDiff: 0,
      repsDiff: 0,
      status: 'first',
    };
  }

  const kgDiff = Number((current.kg - previousLog.kg).toFixed(2));
  const setsDiff = current.sets - previousLog.sets;
  const repsDiff = current.reps - previousLog.reps;

  let status: ComparisonResult['status'] = 'same';
  if (kgDiff > 0) status = 'up';
  else if (kgDiff < 0) status = 'down';

  return {
    previousLog,
    kgDiff,
    setsDiff,
    repsDiff,
    status,
  };
}
