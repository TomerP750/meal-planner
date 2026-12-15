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

export const MACROS_MISMATCH_MESSAGE = `Macros must add up to within ${MACRO_KCAL_TOLERANCE * 100}% of your calories (4 kcal/g protein and carbs, 9 kcal/g fat)`;

// Field rules only. Kept apart from the cross-field check below because Zod
// cannot make a refined schema partial.
const nutritionTargetsFieldsSchema = z.strictObject({
  goalType: z.enum(GOAL_TYPES, { error: 'Choose a goal' }),
  targetKcal: z
    .number({ error: 'Enter your calories' })
    .positive({ error: 'Calories must be more than 0' })
    .max(TARGET_KCAL_MAX, { error: `Calories must be at most ${TARGET_KCAL_MAX}` }),
  proteinG: grams('protein'),
  carbsG: grams('carbs'),
  fatG: grams('fat'),
});

export const nutritionTargetsSchema = nutritionTargetsFieldsSchema.refine(
  (targets) => macrosMatchKcal(targets.targetKcal, targets.proteinG, targets.carbsG, targets.fatG),
  { error: MACROS_MISMATCH_MESSAGE, path: ['targetKcal'] },
);

export type NutritionTargetsDto = z.infer<typeof nutritionTargetsSchema>;

// Editing after sign-up: the client sends only what changed, with the same field
// rules. The API checks the macros against the calories after merging with the
// stored targets, since a single changed value can break the sum.
export const updateNutritionTargetsSchema = nutritionTargetsFieldsSchema.partial();

export type UpdateNutritionTargetsDto = z.infer<typeof updateNutritionTargetsSchema>;
