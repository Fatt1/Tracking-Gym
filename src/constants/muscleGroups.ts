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

export interface MuscleGroupStyle {
  dot: string;
  badge: string;
  chipActive: string;
  cardBorderLeft: string;
  divider: string;
  headingText: string;
}

const DEFAULT_STYLE: MuscleGroupStyle = {
  dot: 'bg-slate-400',
  badge: 'border-slate-200 bg-slate-100 text-slate-700',
  chipActive: 'bg-slate-800 text-white border-slate-800',
  cardBorderLeft: 'border-l-4 border-l-slate-400',
  divider: 'border-slate-200',
  headingText: 'text-slate-700',
};

export const MUSCLE_GROUP_STYLES: Record<string, MuscleGroupStyle> = {
  Ngực: {
    dot: 'bg-rose-500',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    chipActive: 'bg-rose-600 text-white border-rose-600',
    cardBorderLeft: 'border-l-4 border-l-rose-500',
    divider: 'border-rose-200',
    headingText: 'text-rose-700',
  },
  Lưng: {
    dot: 'bg-blue-500',
    badge: 'border-blue-200 bg-blue-50 text-blue-700',
    chipActive: 'bg-blue-600 text-white border-blue-600',
    cardBorderLeft: 'border-l-4 border-l-blue-500',
    divider: 'border-blue-200',
    headingText: 'text-blue-700',
  },
  Vai: {
    dot: 'bg-violet-500',
    badge: 'border-violet-200 bg-violet-50 text-violet-700',
    chipActive: 'bg-violet-600 text-white border-violet-600',
    cardBorderLeft: 'border-l-4 border-l-violet-500',
    divider: 'border-violet-200',
    headingText: 'text-violet-700',
  },
  'Tay trước': {
    dot: 'bg-cyan-500',
    badge: 'border-cyan-200 bg-cyan-50 text-cyan-700',
    chipActive: 'bg-cyan-600 text-white border-cyan-600',
    cardBorderLeft: 'border-l-4 border-l-cyan-500',
    divider: 'border-cyan-200',
    headingText: 'text-cyan-700',
  },
  'Tay sau': {
    dot: 'bg-amber-500',
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
    chipActive: 'bg-amber-500 text-white border-amber-500',
    cardBorderLeft: 'border-l-4 border-l-amber-500',
    divider: 'border-amber-200',
    headingText: 'text-amber-700',
  },
  Chân: {
    dot: 'bg-emerald-500',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    chipActive: 'bg-emerald-600 text-white border-emerald-600',
    cardBorderLeft: 'border-l-4 border-l-emerald-500',
    divider: 'border-emerald-200',
    headingText: 'text-emerald-700',
  },
  Bụng: {
    dot: 'bg-teal-500',
    badge: 'border-teal-200 bg-teal-50 text-teal-700',
    chipActive: 'bg-teal-600 text-white border-teal-600',
    cardBorderLeft: 'border-l-4 border-l-teal-500',
    divider: 'border-teal-200',
    headingText: 'text-teal-700',
  },
};

export function getMuscleGroupStyle(group?: string): MuscleGroupStyle {
  if (!group) return DEFAULT_STYLE;
  return MUSCLE_GROUP_STYLES[group] ?? DEFAULT_STYLE;
}

export const ACTIVITY_LEVELS: Array<{ value: ActivityLevel; label: string }> = [
  { value: 1.2, label: 'Ít vận động (văn phòng)' },
  { value: 1.375, label: 'Nhẹ (1-3 buổi/tuần)' },
  { value: 1.55, label: 'Vừa (3-5 buổi/tuần)' },
  { value: 1.725, label: 'Nặng (6-7 buổi/tuần)' },
  { value: 1.9, label: 'Rất nặng (2 buổi/ngày)' },
];
