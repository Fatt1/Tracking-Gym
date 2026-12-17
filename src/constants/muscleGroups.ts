import type { ActivityLevel } from '../types/gym';

export const DEFAULT_MUSCLE_GROUPS: string[] = [
  'Ngực',
  'Lưng',
  'Vai',
  'Tay trước',
  'Tay sau',
  'Chân',
  'Bụng',
];

export const ACTIVITY_LEVELS: Array<{ value: ActivityLevel; label: string }> = [
  { value: 1.2, label: 'Ít vận động (văn phòng)' },
  { value: 1.375, label: 'Nhẹ (1-3 buổi/tuần)' },
  { value: 1.55, label: 'Vừa (3-5 buổi/tuần)' },
  { value: 1.725, label: 'Nặng (6-7 buổi/tuần)' },
  { value: 1.9, label: 'Rất nặng (2 buổi/ngày)' },
];
