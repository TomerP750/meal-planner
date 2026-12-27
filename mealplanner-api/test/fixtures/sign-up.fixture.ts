import type { SignUpDto } from '@mealplanner/shared';

export const TEST_PASSWORD = 'correct-horse-battery';

/** A valid sign-up body. No catalog foods to avoid, so it doesn't need seeded data. */
export function buildSignUpBody(email: string): SignUpDto {
  return {
    account: {
      firstName: 'Test',
      lastName: 'User',
      email,
      password: TEST_PASSWORD,
    },
    bodyMeasurements: {
      heightCm: 175,
      weightKg: 70,
      age: 30,
      activityLevel: 'MODERATE',
      equationOption: 'MALE',
    },
    plannerSettings: {
      // 4 × 150 + 4 × 250 + 9 × 89 = 2401 kcal, within the 10% macro tolerance of 2400.
      nutritionTargets: {
        goalType: 'MAINTAIN',
        targetKcal: 2400,
        proteinG: 150,
        carbsG: 250,
        fatG: 89,
      },
      eatingStyle: {
        mealsPerDay: 4,
        includeSnack: false,
        dietType: 'OMNIVORE',
        varietyStyle: 'VARIETY',
      },
      foodsToAvoid: { allergens: [], catalogFoodIds: [] },
      weeklyBudget: '350',
      isAutoGenerateEnabled: false,
    },
  };
}
