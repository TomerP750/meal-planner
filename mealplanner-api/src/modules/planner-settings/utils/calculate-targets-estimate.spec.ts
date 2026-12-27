import { describe, expect, it } from 'vitest';
import { kcalFromMacros } from '@mealplanner/shared';
import {
  calculateMaintenanceKcal,
  calculateRestingKcal,
  suggestMacros,
} from './calculate-targets-estimate';

// PRD FR-3a reference calculation: 70 kg, 175 cm, age 30.
const REFERENCE_PERSON = { weightKg: 70, heightCm: 175, age: 30 };

describe('calculateRestingKcal', () => {
  it('should return 1648.75 kcal/day for the PRD reference person when using the male equation', () => {
    expect(
      calculateRestingKcal({ ...REFERENCE_PERSON, equationOption: 'MALE' }),
    ).toBe(1648.75);
  });

  it('should return 1482.75 kcal/day for the PRD reference person when using the female equation', () => {
    expect(
      calculateRestingKcal({ ...REFERENCE_PERSON, equationOption: 'FEMALE' }),
    ).toBe(1482.75);
  });
});

describe('calculateMaintenanceKcal', () => {
  it('should multiply resting energy by the activity factor without rounding', () => {
    expect(calculateMaintenanceKcal(1648.75, 'MODERATE')).toBeCloseTo(
      2555.5625,
      10,
    );
  });

  it('should apply the lowest factor when the activity level is sedentary', () => {
    expect(calculateMaintenanceKcal(1648.75, 'SEDENTARY')).toBeCloseTo(
      1978.5,
      10,
    );
  });
});

describe('suggestMacros', () => {
  it('should suggest macros that add up exactly to the calorie target', () => {
    const { proteinG, carbsG, fatG } = suggestMacros(2555.5625, 70);

    expect(proteinG).toBeCloseTo(126, 10);
    expect(fatG).toBeCloseTo((0.25 * 2555.5625) / 9, 10);
    expect(kcalFromMacros(proteinG, carbsG, fatG)).toBeCloseTo(2555.5625, 10);
  });
});
