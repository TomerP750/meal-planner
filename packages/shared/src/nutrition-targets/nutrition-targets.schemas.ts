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
// cannot make a refined schema partial (planner settings updates need that).
export const nutritionTargetsFieldsSchema = z.strictObject({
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

/**
 * What POST /api/planner/settings/estimate-targets returns (PRD FR-3). The request
 * body is the body measurements (bodyMeasurementsSchema). Values are unrounded:
 * round them only for display. Nothing is saved; the user confirms or edits the
 * suggestion, which then passes nutritionTargetsSchema like manual targets.
 */
export type TargetsEstimateResponse = {
  /** Identifies the equation, activity factor table and macro split used, for saved plans. */
  methodVersion: string;
  /** Mifflin–St Jeor resting energy, kcal/day. Not a full-day target. */
  restingKcal: number;
  activityFactor: number;
  /** restingKcal × activityFactor: the suggested daily calories (no deficit or surplus). */
  maintenanceKcal: number;
  suggestedTargets: Omit<NutritionTargetsDto, 'goalType'>;
};
