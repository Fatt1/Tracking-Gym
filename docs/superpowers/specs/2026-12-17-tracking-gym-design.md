# Tracking Gym — Design Document

**Date:** 2026-12-17  
**Stack:** React + TypeScript + Vite + Tailwind CSS + Firebase Firestore (Realtime)

---

## 1. Intent & Goals

Xây dựng web app **Tracking Gym** tối giản, **mobile-first** cho 2 người tập chung tại phòng gym:
- **Không cần đăng nhập / tài khoản**: Mở web là vào thẳng không gian tập chung, dữ liệu đồng bộ **realtime** giữa 2 điện thoại qua Firestore `onSnapshot`.
- **Tracking buổi tập linh hoạt**: Gắn nhiều nhóm cơ tùy ý cho mỗi ngày (VD: Ngực + Bụng), chọn bài tập qua dropdown tìm kiếm (có thể thêm/xóa/sửa bài tập).
- **Nhập tạ cực nhanh cho 2 người**: Mỗi bài tập cho mỗi người chỉ lưu 3 thông số `sets × reps × kg` (VD: `3 × 10 × 60kg`) với nút tăng/giảm nhanh (`-2.5kg` / `+2.5kg`).
- **So sánh tiến độ tức thì**: Tự động hiển thị kết quả buổi tập gần nhất của bài đó cho từng người (`+2.5kg`, `-2.5kg`, hoặc `=`).
- **Lên lịch tuần & Nghỉ riêng từng người**: Cài đặt lịch mẫu theo tuần (Thứ 2 → Chủ Nhật, ngày tập nhóm cơ gì / ngày nghỉ), và có thể đánh dấu **nghỉ riêng cho 1 trong 2 người** vào bất kỳ ngày nào.
- **Lịch sử ngày tập**: Xem lại trên lịch tháng ngày nào đã tập gì, ai tập ai nghỉ.
- **Hồ sơ & TDEE**: Tạo/sửa hồ sơ 2 người (Tên, Giới tính, Tuổi, Chiều cao, Cân nặng, Mức độ vận động) để tự động tính BMR & TDEE.

### Non-Goals
- Không làm hệ thống đăng nhập (Firebase Auth) hay phân quyền nhiều phòng tập.
- Không lưu chi tiết từng hiệp khác mức tạ (chỉ lưu `sets × reps × kg`).

---

## 2. Architecture & Data Model (Firebase Firestore)

Sử dụng **5 collection phẳng** để query đơn giản, đồng bộ realtime nhanh và tránh lồng dữ liệu sâu:

1. **`profiles/{profileId}`** (`profile_1`, `profile_2`)
   - `id`: string
   - `name`: string
   - `gender`: `"male" | "female"`
   - `age`: number
   - `heightCm`: number
   - `weightKg`: number
   - `activityLevel`: `1.2 | 1.375 | 1.55 | 1.725 | 1.9`
   - `updatedAt`: number (timestamp ms)

2. **`exercises/{exerciseId}`**
   - `id`: string
   - `name`: string
   - `muscleGroup`: string (VD: `"Ngực"`, `"Lưng"`, `"Vai"`, `"Tay trước"`, `"Tay sau"`, `"Chân"`, `"Bụng"`)
   - `updatedAt`: number

3. **`weeklySchedule/{dayOfWeek}`** (`"0"` = Chủ Nhật .. `"6"` = Thứ 7)
   - `dayOfWeek`: number (`0..6`)
   - `muscleGroups`: string[]
   - `isRestDay`: boolean
   - `updatedAt`: number

4. **`workouts/{YYYY-MM-DD}`** (Dùng chính ngày làm document ID)
   - `date`: string (`"YYYY-MM-DD"`)
   - `muscleGroups`: string[]
   - `memberStatus`: `Record<string, "workout" | "rest">`
   - `updatedAt`: number

5. **`exerciseLogs/{YYYY-MM-DD}_{exerciseId}_{profileId}`** (Deterministic ID để upsert an toàn khi 2 máy cùng sửa)
   - `id`: string
   - `workoutDate`: string (`"YYYY-MM-DD"`)
   - `exerciseId`: string
   - `exerciseName`: string
   - `profileId`: string
   - `sets`: number
   - `reps`: number
   - `kg`: number
   - `updatedAt`: number

---

## 3. Core Logic Rules

- **Tính BMR & TDEE (Mifflin-St Jeor)**:
  - Nam: `BMR = 10 * weightKg + 6.25 * heightCm - 5 * age + 5`
  - Nữ: `BMR = 10 * weightKg + 6.25 * heightCm - 5 * age - 161`
  - `TDEE = Math.round(BMR * activityLevel)`
- **So sánh buổi gần nhất**:
  - Với `(exerciseId, profileId, currentDate)`: tìm log có `workoutDate < currentDate` lớn nhất.
  - Tính `kgDiff = currentKg - prevKg`, `setsDiff = currentSets - prevSets`, `repsDiff = currentReps - prevReps`.
  - Nếu chưa có log trước đó → hiển thị `"Lần đầu tập bài này"`.
- **Áp dụng Lịch tuần vào Ngày chưa có dữ liệu**:
  - Nếu `workouts/{date}` chưa tồn tại trong Firestore, UI tự lấy gợi ý từ `weeklySchedule/{dayOfWeek}`:
    - Nếu `isRestDay === true`: mặc định `memberStatus` cả 2 là `"rest"`, `muscleGroups: []`.
    - Nếu `isRestDay === false`: mặc định `memberStatus` cả 2 là `"workout"`, `muscleGroups` từ lịch tuần.
  - Bất kỳ thao tác nào (thêm/bớt nhóm cơ, đổi trạng thái Tập/Nghỉ, thêm bài tập) sẽ lưu `workouts/{date}` lên Firestore ngay lập tức.

---

## 4. Mobile-First UI Design

- **Layout**: Tối ưu màn hình dọc `360px–430px` (dùng 1 tay ở phòng gym), `max-w-md mx-auto`, **Bottom Navigation Bar** cố định 4 tab với vùng bấm tối thiểu `44×44px`:
  1. **Hôm nay** (`/`) — Chọn ngày (`< Hôm nay >`), chip nhóm cơ linh hoạt (`+ Thêm nhóm cơ`), toggle nhanh `[🏋️ Tập / 😴 Nghỉ]` cho từng người, Combobox tìm kiếm bài tập (có nút `+ Tạo bài mới`), danh sách **Card bài tập 2 cột** (nút `-2.5` / `+2.5` kg, nhập `Set`, `Rep`, badge so sánh buổi trước; cột của người đang nghỉ tự thu gọn).
  2. **Lịch** (`/calendar`) — Lịch tháng hiển thị màu sắc từng ngày (🟢 cả 2 tập, 🟡 1 người tập / 1 người nghỉ, ⚪ nghỉ chung, ⬜ dự kiến theo lịch tuần), bấm vào ngày để nhảy sang xem/sửa ngày đó; có nút mở **Cài đặt lịch tuần (T2–CN)**.
  3. **Bài tập** (`/exercises`) — Danh mục bài tập: tìm kiếm, lọc theo nhóm cơ, thêm / sửa / xóa bài tập.
  4. **Hồ sơ** (`/profiles`) — Form chỉnh sửa thông tin 2 người & hiển thị BMR / TDEE realtime.
