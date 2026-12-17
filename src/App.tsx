import { useMemo, useState } from 'react';
import { BottomNav, type AppTab } from './components/BottomNav';
import { useGymData } from './hooks/useGymData';
import { CalendarPage } from './pages/CalendarPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { ProfilesPage } from './pages/ProfilesPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { formatDateKey, resolveWorkoutForDate } from './utils/schedule';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('workout');
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateKey(new Date()));

  const {
    profiles,
    exercises,
    weeklySchedule,
    workoutsByDate,
    exerciseLogs,
    loading,
    error,
    isFirebaseConfigured,
    saveProfile,
    saveExercise,
    deleteExercise,
    saveWeeklyScheduleDay,
    saveWorkoutDay,
    updateMemberStatus,
    upsertExerciseLog,
    removeExerciseFromWorkout,
  } = useGymData();

  const profileIds = useMemo(() => profiles.map((p) => p.id), [profiles]);
  const currentWorkout = useMemo(
    () =>
      resolveWorkoutForDate(
        selectedDate,
        workoutsByDate[selectedDate],
        weeklySchedule,
        profileIds
      ),
    [selectedDate, workoutsByDate, weeklySchedule, profileIds]
  );

  const handleQuickCreateExercise = async (name: string, muscleGroup: string) => {
    return saveExercise({ name, muscleGroup });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <h1 className="text-base font-extrabold tracking-tight text-slate-900">
            Tracking Gym
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isFirebaseConfigured
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isFirebaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {isFirebaseConfigured ? 'Realtime' : 'Demo cục bộ'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-md px-3.5 pt-3.5">
        {!isFirebaseConfigured && (
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <strong>Chưa cấu hình Firebase (.env)</strong> — đang chạy ở chế độ Demo cục bộ (dữ liệu sẽ mất khi tải lại trang và không đồng bộ realtime).
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            Lỗi kết nối Firebase: {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang đồng bộ dữ liệu...
          </div>
        ) : (
          <>
            {activeTab === 'workout' && (
              <WorkoutPage
                selectedDate={selectedDate}
                onChangeDate={setSelectedDate}
                profiles={profiles}
                exercises={exercises}
                workout={currentWorkout}
                allLogs={exerciseLogs}
                onSaveWorkout={(w) => {
                  const changedProfile = profiles.find(
                    (p) => w.memberStatus[p.id] !== currentWorkout.memberStatus[p.id]
                  );
                  if (
                    changedProfile &&
                    w.muscleGroups.length === currentWorkout.muscleGroups.length
                  ) {
                    return updateMemberStatus(
                      w,
                      changedProfile.id,
                      w.memberStatus[changedProfile.id]
                    );
                  }
                  return saveWorkoutDay(w);
                }}
                onUpsertLog={upsertExerciseLog}
                onRemoveExerciseFromWorkout={removeExerciseFromWorkout}
                onQuickCreateExercise={handleQuickCreateExercise}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarPage
                profiles={profiles}
                workoutsByDate={workoutsByDate}
                weeklySchedule={weeklySchedule}
                exerciseLogs={exerciseLogs}
                onSelectDateToEdit={(date) => {
                  setSelectedDate(date);
                  setActiveTab('workout');
                }}
                onSaveWeeklyScheduleDay={saveWeeklyScheduleDay}
              />
            )}

            {activeTab === 'exercises' && (
              <ExercisesPage
                exercises={exercises}
                onSaveExercise={saveExercise}
                onDeleteExercise={deleteExercise}
              />
            )}

            {activeTab === 'profiles' && (
              <ProfilesPage profiles={profiles} onSaveProfile={saveProfile} />
            )}
          </>
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}
