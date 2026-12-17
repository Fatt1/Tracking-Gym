# Tracking Gym Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng web app React + TypeScript + Firebase Firestore (realtime, không cần đăng nhập) tối ưu cho điện thoại để 2 người tập gym cùng theo dõi lịch tập, bài tập (`sets × reps × kg`), so sánh buổi gần nhất, đánh dấu nghỉ riêng từng người và tính TDEE.

**Architecture:** Frontend React + Tailwind CSS thiết kế mobile-first (`max-w-md mx-auto`, Bottom Navigation 4 tab, touch target tối thiểu 44px). Backend dùng 5 collection phẳng trên Firebase Firestore (`profiles`, `exercises`, `weeklySchedule`, `workouts`, `exerciseLogs`) đồng bộ realtime qua `onSnapshot`, tách toàn bộ logic tính toán (TDEE, so sánh buổi gần nhất, gộp lịch tuần) thành pure functions dễ kiểm thử bằng Vitest.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Firebase JS SDK v11 (`firebase/firestore`), Lucide React, Vitest + `@testing-library/react`.

**Spec:** `docs/superpowers/specs/2026-12-17-tracking-gym-design.md`

## Global Constraints
- Không dùng Firebase Auth / không yêu cầu đăng nhập.
- Giao diện mobile-first (`360px–430px`), các nút bấm chính cao tối thiểu `44px` (`min-h-11`).
- Mỗi bài tập cho mỗi người chỉ lưu `sets`, `reps`, `kg` (không lưu từng hiệp riêng lẻ).
- Document ID của `workouts` là `YYYY-MM-DD`; của `exerciseLogs` là `${workoutDate}_${exerciseId}_${profileId}`.
- Toàn bộ cấu hình Firebase đọc từ biến môi trường `import.meta.env.VITE_FIREBASE_*` (không hardcode key thật).

## Review Focus
- Nhập tuổi/chiều cao/cân nặng <= 0 hoặc rỗng khi tính TDEE: trả về `null` (hiển thị `"--"`), không ra `NaN` hay số âm (Task 2).
- Bài tập bodyweight `kg = 0` hoặc tập lần đầu chưa có lịch sử: so sánh hiển thị đúng `"Lần đầu"` hoặc `"="`, không bị lỗi falsy `0` (Task 2).
- Một người đánh dấu `"rest"` trong khi người kia `"workout"`: UI khóa/thu gọn cột người nghỉ nhưng không xóa dữ liệu log cũ nếu có (Task 6).
- Tìm kiếm bài tập trong dropdown có dấu/không dấu tiếng Việt hoặc không khớp: lọc chuẩn xác và hiện nút `"+ Thêm bài mới"` ngay trong dropdown (Task 5).
- Sửa `sets`/`reps`/`kg` liên tục từ 2 máy cùng lúc: upsert theo deterministic ID `${workoutDate}_${exerciseId}_${profileId}` không tạo bản ghi trùng (Task 3).

---

### Task 1: Project Scaffolding, Tailwind Mobile-First Setup & Core Types

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`
- Create: `src/types/gym.ts`, `src/constants/muscleGroups.ts`
- Create: `.env.example`

**Interfaces:**
- Produces:
  - Types in `src/types/gym.ts`: `Gender`, `ActivityLevel`, `Profile`, `Exercise`, `WeeklyScheduleDay`, `MemberStatus`, `WorkoutDay`, `ExerciseLog`, `ComparisonResult`
  - Constants in `src/constants/muscleGroups.ts`: `DEFAULT_MUSCLE_GROUPS: string[]`, `ACTIVITY_LEVELS: Array<{ value: ActivityLevel; label: string }>`

- [ ] **Step 1: Initialize Vite React-TS project and install dependencies**

Run:
```powershell
npm create vite@latest . -- --template react-ts
npm install firebase lucide-react
npm install -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom jsdom
```
Expected: `package.json` created with React, Firebase, Tailwind CSS, Vitest, and Testing Library installed.

- [ ] **Step 2: Configure `vite.config.ts` (Tailwind v4 + Vitest jsdom) and `src/index.css`**

Update `vite.config.ts` to include `@tailwindcss/vite` plugin and `test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts' }`. Create `src/test/setup.ts` importing `@testing-library/jest-dom`. Update `index.html` viewport with `width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no` and Vietnamese title `Tracking Gym`.

- [ ] **Step 3: Create `src/types/gym.ts` and `src/constants/muscleGroups.ts`**

Define exact interfaces matching the spec:
- `Profile`: `{ id: string; name: string; gender: "male" | "female"; age: number; heightCm: number; weightKg: number; activityLevel: ActivityLevel; updatedAt: number }`
- `Exercise`: `{ id: string; name: string; muscleGroup: string; updatedAt: number }`
- `WeeklyScheduleDay`: `{ dayOfWeek: number; muscleGroups: string[]; isRestDay: boolean; updatedAt: number }`
- `WorkoutDay`: `{ date: string; muscleGroups: string[]; memberStatus: Record<string, "workout" | "rest">; updatedAt: number }`
- `ExerciseLog`: `{ id: string; workoutDate: string; exerciseId: string; exerciseName: string; profileId: string; sets: number; reps: number; kg: number; updatedAt: number }`
- `ComparisonResult`: `{ previousLog: ExerciseLog | null; kgDiff: number; setsDiff: number; repsDiff: number; status: "first" | "up" | "down" | "same" }`

- [ ] **Step 4: Create `.env.example` for Firebase config**

Include `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.

- [ ] **Step 5: Verify Vitest runs cleanly**

Run: `npx vitest run`
Expected: Exits cleanly (0 tests or smoke test passes).

- [ ] **Step 6: Commit**

```powershell
git add .
git commit -m "chore: scaffold React + Vite + Tailwind + Vitest and define gym types"
```

---

### Task 2: Domain Pure Functions (TDEE, Comparison & Schedule Resolution)

**Files:**
- Create: `src/utils/tdee.ts`, `src/utils/comparison.ts`, `src/utils/schedule.ts`
- Test: `src/utils/__tests__/tdee.test.ts`, `src/utils/__tests__/comparison.test.ts`, `src/utils/__tests__/schedule.test.ts`

**Interfaces:**
- Consumes: `Profile`, `ExerciseLog`, `WeeklyScheduleDay`, `WorkoutDay` from `src/types/gym.ts`
- Produces:
  - `calculateBmrAndTdee(input: Pick<Profile, "gender" | "age" | "heightCm" | "weightKg" | "activityLevel">): { bmr: number; tdee: number } | null`
  - `compareWithPreviousLog(current: { sets: number; reps: number; kg: number }, allLogs: ExerciseLog[], exerciseId: string, profileId: string, currentDate: string): ComparisonResult`
  - `resolveWorkoutForDate(date: string, existingWorkout: WorkoutDay | undefined, weeklySchedule: WeeklyScheduleDay[], profileIds: string[]): WorkoutDay`
  - `formatDateKey(date: Date): string`, `normalizeVietnamese(text: string): string`

- [ ] **Step 1: Write failing tests for `calculateBmrAndTdee`, `compareWithPreviousLog`, and `resolveWorkoutForDate`**

Include edge cases from Review Focus:
- `calculateBmrAndTdee`: valid male/female calculations + returns `null` when `age <= 0`, `heightCm <= 0`, or `weightKg <= 0`.
- `compareWithPreviousLog`: returns `status: "first"` when no log `< currentDate`; picks the most recent `workoutDate < currentDate` (ignores future or same-day logs); handles `kg = 0` (bodyweight) returning `"same"` when previous was also `0`.
- `resolveWorkoutForDate`: returns `existingWorkout` if present; otherwise falls back to `weeklySchedule` matching `new Date(date + "T00:00:00").getDay()`, setting all `profileIds` to `"rest"` if `isRestDay` is true or `"workout"` if false.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/utils/__tests__`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/utils/tdee.ts`, `src/utils/comparison.ts`, and `src/utils/schedule.ts`**

Implement Mifflin-St Jeor formula, deterministic previous-log lookup, Vietnamese diacritic-insensitive normalizer (`normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")`), and date helpers.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/utils/__tests__`
Expected: PASS (all assertions green).

- [ ] **Step 5: Commit**

```powershell
git add src/utils/
git commit -m "feat: add TDEE, exercise comparison, and weekly schedule pure utilities"
```

---

### Task 3: Firebase Setup & Realtime Firestore Service / Hooks

**Files:**
- Create: `src/lib/firebase.ts`, `src/services/firestoreService.ts`, `src/hooks/useGymData.ts`
- Test: `src/services/__tests__/firestoreService.test.ts`

**Interfaces:**
- Consumes: `Profile`, `Exercise`, `WeeklyScheduleDay`, `WorkoutDay`, `ExerciseLog`
- Produces:
  - `db` from `src/lib/firebase.ts`
  - `buildExerciseLogId(workoutDate: string, exerciseId: string, profileId: string): string`
  - `upsertProfile(profile: Profile): Promise<void>`
  - `saveExercise(exercise: Omit<Exercise, "id" | "updatedAt"> & { id?: string }): Promise<string>`
  - `deleteExercise(exerciseId: string): Promise<void>`
  - `saveWeeklyScheduleDay(day: WeeklyScheduleDay): Promise<void>`
  - `saveWorkoutDay(workout: WorkoutDay): Promise<void>`
  - `upsertExerciseLog(log: Omit<ExerciseLog, "id" | "updatedAt">): Promise<void>`
  - `deleteExerciseLogsForWorkoutExercise(workoutDate: string, exerciseId: string, profileIds: string[]): Promise<void>`
  - `useGymData(): { profiles: Profile[]; exercises: Exercise[]; weeklySchedule: WeeklyScheduleDay[]; workoutsByDate: Record<string, WorkoutDay>; exerciseLogs: ExerciseLog[]; loading: boolean; error: string | null }`

- [ ] **Step 1: Write failing unit tests for `buildExerciseLogId` and `firestoreService` upsert behavior**

Test that `buildExerciseLogId("2026-12-17", "ex1", "profile_1")` returns `"2026-12-17_ex1_profile_1"` and `upsertExerciseLog` calls `setDoc` with deterministic ID (mocking `firebase/firestore`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/services/__tests__/firestoreService.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/firebase.ts`, `src/services/firestoreService.ts`, and `src/hooks/useGymData.ts`**

- `useGymData` subscribes to all 5 collections via `onSnapshot` and seeds default `profile_1` ("Bạn"), `profile_2` ("Bạn tập cùng"), and 7 `weeklySchedule` days if empty on first run.
- Use `setDoc(..., { merge: true })` for `profiles`, `workouts`, `weeklySchedule`, and `exerciseLogs` so concurrent edits from 2 phones never duplicate documents.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/services/__tests__/firestoreService.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/ src/services/ src/hooks/
git commit -m "feat: add Firebase Firestore realtime service and useGymData hook"
```

---

### Task 4: Mobile App Shell & Profiles / TDEE Page

**Files:**
- Create: `src/components/BottomNav.tsx`, `src/pages/ProfilesPage.tsx`
- Test: `src/pages/__tests__/ProfilesPage.test.tsx`

**Interfaces:**
- Consumes: `Profile`, `ACTIVITY_LEVELS`, `calculateBmrAndTdee`, `upsertProfile`
- Produces:
  - `BottomNav({ activeTab, onChangeTab })` with tabs `"workout" | "calendar" | "exercises" | "profiles"`
  - `ProfilesPage({ profiles, onSaveProfile })`

- [ ] **Step 1: Write failing component test for `ProfilesPage`**

Verify switching between `profile_1` and `profile_2`, editing weight/height, displaying calculated BMR & TDEE, and calling `onSaveProfile` on submit.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/pages/__tests__/ProfilesPage.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `BottomNav.tsx` and `ProfilesPage.tsx`**

Mobile-first layout: sticky bottom bar (`h-16`, 4 icon+label buttons, `min-h-11`), profile switcher pills at top, large numeric inputs (`inputMode="decimal"`), instant BMR & TDEE preview card.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/pages/__tests__/ProfilesPage.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/BottomNav.tsx src/pages/ProfilesPage.tsx src/pages/__tests__/ProfilesPage.test.tsx
git commit -m "feat: add mobile BottomNav and Profiles TDEE page"
```

---

### Task 5: Exercise Directory & Searchable Combobox (CRUD)

**Files:**
- Create: `src/components/ExerciseCombobox.tsx`, `src/pages/ExercisesPage.tsx`
- Test: `src/components/__tests__/ExerciseCombobox.test.tsx`

**Interfaces:**
- Consumes: `Exercise`, `DEFAULT_MUSCLE_GROUPS`, `normalizeVietnamese`, `saveExercise`, `deleteExercise`
- Produces:
  - `ExerciseCombobox({ exercises, selectedMuscleGroups, onSelectExercise, onQuickCreateExercise })`
  - `ExercisesPage({ exercises, onSaveExercise, onDeleteExercise })`

- [ ] **Step 1: Write failing component test for `ExerciseCombobox`**

Verify:
- Filtering works with Vietnamese without diacritics (`"nguc"` matches `"Đẩy ngực ngang"`).
- Prioritizes exercises matching `selectedMuscleGroups`.
- When search text has no exact match, shows `"+ Thêm bài \"...\""` button and calls `onQuickCreateExercise`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/ExerciseCombobox.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `ExerciseCombobox.tsx` and `ExercisesPage.tsx`**

Touch-friendly dropdown list (`min-h-11` per item), inline quick-add modal/drawer, and full CRUD list in `ExercisesPage` with muscle group filter chips.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/ExerciseCombobox.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/ExerciseCombobox.tsx src/pages/ExercisesPage.tsx src/components/__tests__/ExerciseCombobox.test.tsx
git commit -m "feat: add searchable ExerciseCombobox and Exercises CRUD page"
```

---

### Task 6: Today Workout Logger (2-Person Card, Quick Steppers, Rest Toggle & Comparison)

**Files:**
- Create: `src/components/WorkoutExerciseCard.tsx`, `src/pages/WorkoutPage.tsx`
- Test: `src/pages/__tests__/WorkoutPage.test.tsx`

**Interfaces:**
- Consumes: `WorkoutDay`, `Profile`, `Exercise`, `ExerciseLog`, `compareWithPreviousLog`, `ExerciseCombobox`, `saveWorkoutDay`, `upsertExerciseLog`, `deleteExerciseLogsForWorkoutExercise`
- Produces:
  - `WorkoutExerciseCard({ exerciseName, muscleGroup, profiles, memberStatus, logsByProfile, allLogs, currentDate, onUpdateLog, onRemoveExercise })`
  - `WorkoutPage({ selectedDate, onChangeDate, profiles, exercises, workout, allLogs, onSaveWorkout, onUpsertLog, onRemoveExerciseFromWorkout, onQuickCreateExercise })`

- [ ] **Step 1: Write failing component test for `WorkoutPage` and `WorkoutExerciseCard`**

Verify:
- Toggling muscle group chips updates `workout.muscleGroups` via `onSaveWorkout`.
- Toggling Person 2 to `"rest"` disables/collapses Person 2's log inputs and shows `"Nghỉ hôm nay"`, while Person 1 remains editable.
- Clicking `+2.5` kg stepper calls `onUpsertLog` with incremented `kg` and renders comparison diff badge against previous log.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/pages/__tests__/WorkoutPage.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `WorkoutExerciseCard.tsx` and `WorkoutPage.tsx`**

Mobile-first card design:
- Sticky date + muscle-group chips + 2-person `[🏋️ Tập / 😴 Nghỉ]` toggle bar.
- 2-column grid inside each exercise card (`grid-cols-2 gap-2`) with compact `Set` / `Rep` numeric inputs and `-2.5` / `+2.5` kg stepper buttons (`min-h-11`).
- Color-coded comparison badge (`text-emerald-600` for `+`, `text-rose-600` for `-`, `text-slate-500` for `=`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/pages/__tests__/WorkoutPage.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/WorkoutExerciseCard.tsx src/pages/WorkoutPage.tsx src/pages/__tests__/WorkoutPage.test.tsx
git commit -m "feat: add 2-person WorkoutPage with quick weight steppers, rest toggle, and comparison"
```

---

### Task 7: Calendar History, Weekly Schedule Settings & App Integration

**Files:**
- Create: `src/components/WeeklyScheduleModal.tsx`, `src/pages/CalendarPage.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/pages/__tests__/CalendarPage.test.tsx`

**Interfaces:**
- Consumes: `WorkoutDay`, `WeeklyScheduleDay`, `Profile`, `ExerciseLog`, `resolveWorkoutForDate`, `saveWeeklyScheduleDay`, `BottomNav`, `WorkoutPage`, `ExercisesPage`, `ProfilesPage`
- Produces:
  - `WeeklyScheduleModal({ isOpen, onClose, weeklySchedule, onSaveDay })`
  - `CalendarPage({ profiles, workoutsByDate, weeklySchedule, exerciseLogs, onSelectDateToEdit, onSaveWeeklyScheduleDay })`
  - `App()` wiring all 4 tabs and `useGymData()`

- [ ] **Step 1: Write failing component test for `CalendarPage`**

Verify:
- Renders month grid with distinct visual indicators for: both active, 1 active / 1 rest, both rest, and future scheduled days.
- Clicking a date shows that day's summary (muscle groups, member status, logged exercises) and a `"Mở buổi tập ngày này"` button that triggers `onSelectDateToEdit(date)`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/pages/__tests__/CalendarPage.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `WeeklyScheduleModal.tsx`, `CalendarPage.tsx`, and wire `src/App.tsx`**

Ensure mobile-friendly 7-column calendar grid, bottom-sheet modal for Weekly Schedule (T2–CN), and clear banner in `App.tsx` if Firebase env vars are missing.

- [ ] **Step 4: Run full test suite and production build**

Run:
```powershell
npx vitest run
npm run build
```
Expected: All Vitest tests PASS and `vite build` succeeds with 0 TypeScript/bundle errors.

- [ ] **Step 5: Commit**

```powershell
git add src/components/WeeklyScheduleModal.tsx src/pages/CalendarPage.tsx src/App.tsx src/main.tsx src/pages/__tests__/CalendarPage.test.tsx
git commit -m "feat: add CalendarPage, WeeklyScheduleModal, and wire full Tracking Gym app"
```
