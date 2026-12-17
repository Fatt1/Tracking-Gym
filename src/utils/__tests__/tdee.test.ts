import { describe, expect, it } from 'vitest';
import { calculateBmrAndTdee } from '../tdee';

describe('calculateBmrAndTdee', () => {
  it('calculates BMR and TDEE for male using Mifflin-St Jeor', () => {
    const result = calculateBmrAndTdee({
      gender: 'male',
      age: 25,
      heightCm: 175,
      weightKg: 70,
      activityLevel: 1.55,
    });
    // BMR = 10*70 + 6.25*175 - 5*25 + 5 = 700 + 1093.75 - 125 + 5 = 1673.75 -> 1674
    // TDEE = round(1673.75 * 1.55) = round(2594.3125) = 2594
    expect(result).toEqual({ bmr: 1674, tdee: 2594 });
  });

  it('calculates BMR and TDEE for female using Mifflin-St Jeor', () => {
    const result = calculateBmrAndTdee({
      gender: 'female',
      age: 24,
      heightCm: 160,
      weightKg: 55,
      activityLevel: 1.375,
    });
    // BMR = 10*55 + 6.25*160 - 5*24 - 161 = 550 + 1000 - 120 - 161 = 1269
    // TDEE = round(1269 * 1.375) = round(1744.875) = 1745
    expect(result).toEqual({ bmr: 1269, tdee: 1745 });
  });

  it('returns null when age, height, or weight is <= 0 or NaN', () => {
    expect(
      calculateBmrAndTdee({
        gender: 'male',
        age: 0,
        heightCm: 175,
        weightKg: 70,
        activityLevel: 1.55,
      })
    ).toBeNull();

    expect(
      calculateBmrAndTdee({
        gender: 'female',
        age: 25,
        heightCm: -10,
        weightKg: 55,
        activityLevel: 1.2,
      })
    ).toBeNull();

    expect(
      calculateBmrAndTdee({
        gender: 'male',
        age: 25,
        heightCm: 175,
        weightKg: Number.NaN,
        activityLevel: 1.55,
      })
    ).toBeNull();
  });
});
