import { z } from 'zod';
import { GOAL_TYPES } from '../planner/enums';
import { MACRO_KCAL_TOLERANCE, macrosMatchKcal } from './nutrition';

// Onboarding step 3. Daily values; the user may derive fat with fatFromKcal,
// but all four are always sent and must add up (PRD FR-2).

export const TARGET_KCAL_MAX = 10000;
export const MACRO_GRAMS_MAX = 1000;

const grams = (label: string) =>
  z
    .number({ error: `Enter your ${label}` })
    .positive({ error: `${label} must be more than 0` })
    .max(MACRO_GRAMS_MAX, { error: `${label} must be at most ${MACRO_GRAMS_MAX} g` });

export const nutritionTargetsSchema = z
  .strictObject({
    goalType: z.enum(GOAL_TYPES, { error: 'Choose a goal' }),
    targetKcal: z
      .number({ error: 'Enter your calories' })
      .positive({ error: 'Calories must be more than 0' })
      .max(TARGET_KCAL_MAX, { error: `Calories must be at most ${TARGET_KCAL_MAX}` }),
    proteinG: grams('protein'),
    carbsG: grams('carbs'),
    fatG: grams('fat'),
  })
  .refine((t) => macrosMatchKcal(t.targetKcal, t.proteinG, t.carbsG, t.fatG), {
    error: `Macros must add up to within ${MACRO_KCAL_TOLERANCE * 100}% of your calories (4 kcal/g protein and carbs, 9 kcal/g fat)`,
    path: ['targetKcal'],
  });

export type NutritionTargetsInput = z.infer<typeof nutritionTargetsSchema>;
