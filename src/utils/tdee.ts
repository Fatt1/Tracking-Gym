import type { Profile } from '../types/gym';

export type TdeeInput = Pick<
  Profile,
  'gender' | 'age' | 'heightCm' | 'weightKg' | 'activityLevel'
>;

export function calculateBmrAndTdee(
  input: TdeeInput
): { bmr: number; tdee: number } | null {
  const { gender, age, heightCm, weightKg, activityLevel } = input;
  if (
    !Number.isFinite(age) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(weightKg) ||
    age <= 0 ||
    heightCm <= 0 ||
    weightKg <= 0
  ) {
    return null;
  }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const rawBmr = gender === 'male' ? base + 5 : base - 161;
  return {
    bmr: Math.round(rawBmr),
    tdee: Math.round(rawBmr * activityLevel),
  };
}
