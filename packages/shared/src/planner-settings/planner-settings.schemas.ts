import { z } from 'zod';
import { moneySchema } from '../common/money.schemas';
import { favoriteFoodIdsSchema, foodsToAvoidSchema } from '../foods/foods.schemas';
import { nutritionTargetsSchema } from '../nutrition-targets/nutrition-targets.schemas';
import { DIET_TYPES, VARIETY_STYLES, type MealSlot } from '../planner/enums';

export const MEALS_PER_DAY = { min: 3, max: 6 } as const;
// Every allowed meals-per-day value, for pickers. Keep in step with MEALS_PER_DAY.
export const MEAL_COUNT_OPTIONS = [3, 4, 5, 6] as const;

// Which time-of-day slots a day has for each number of meals, in day order.
const MEAL_SLOTS_BY_COUNT: Record<number, readonly MealSlot[]> = {
  3: ['BREAKFAST', 'LUNCH', 'DINNER'],
  4: ['BREAKFAST', 'LUNCH', 'AFTERNOON', 'DINNER'],
  5: ['BREAKFAST', 'MID_MORNING', 'LUNCH', 'AFTERNOON', 'DINNER'],
  6: ['BREAKFAST', 'MID_MORNING', 'LUNCH', 'AFTERNOON', 'DINNER', 'EVENING'],
};

/** A day's meal slots in order, snack last when included. Throws for meals outside 3–6. */
export function mealSlotsForDay(mealsPerDay: number, includeSnack: boolean): MealSlot[] {
  const slots = MEAL_SLOTS_BY_COUNT[mealsPerDay];
  if (!slots) {
    throw new RangeError(
      `mealsPerDay must be ${MEALS_PER_DAY.min}–${MEALS_PER_DAY.max}, got ${mealsPerDay}`,
    );
  }
  return includeSnack ? [...slots, 'SNACK'] : [...slots];
}

/** Number of meal slots in a day: the meals plus the snack when included. */
export function mealSlotCount(mealsPerDay: number, includeSnack: boolean): number {
  return mealsPerDay + (includeSnack ? 1 : 0);
}

export const eatingStyleSchema = z.strictObject({
  mealsPerDay: z
    .number({ error: 'Choose meals per day' })
    .int()
    .min(MEALS_PER_DAY.min, {
      error: `Choose ${MEALS_PER_DAY.min}–${MEALS_PER_DAY.max} meals`,
    })
    .max(MEALS_PER_DAY.max, {
      error: `Choose ${MEALS_PER_DAY.min}–${MEALS_PER_DAY.max} meals`,
    }),
  includeSnack: z.boolean(),
  dietType: z.enum(DIET_TYPES, { error: 'Choose a diet type' }),
  varietyStyle: z.enum(VARIETY_STYLES, { error: 'Choose a variety style' }),
});

export type EatingStyleDto = z.infer<typeof eatingStyleSchema>;

// The planner settings sections sent whole at sign-up. Body measurements are kept apart
// (their own resource).
export const signUpPlannerSettingsSchema = z.strictObject({
  nutritionTargets: nutritionTargetsSchema,
  eatingStyle: eatingStyleSchema,
  foodsToAvoid: foodsToAvoidSchema,
  // ILS for one person for the whole week, a decimal string (PRD FR-4).
  weeklyBudget: moneySchema,
  // Generate the coming week's plan automatically (PRD FR-12). Never the first plan:
  // the user generates that one, so turning it on at sign-up applies from the next week.
  isAutoGenerateEnabled: z.boolean(),
});

// Everything a weekly plan is built from, as GET and PATCH api/planner/settings return it.
// Favorite foods are picked after sign-up, on the My foods page.
export const plannerSettingsSchema = signUpPlannerSettingsSchema.extend({
  favoriteFoodIds: favoriteFoodIdsSchema,
});

export type PlannerSettingsDto = z.infer<typeof plannerSettingsSchema>;

// Editing after sign-up: the client sends only the sections that changed. A sent
// section is whole and replaces the stored one, so each keeps its own checks
// (the macros must still add up to the calories).
export const updatePlannerSettingsSchema = plannerSettingsSchema.partial();

export type UpdatePlannerSettingsDto = z.infer<typeof updatePlannerSettingsSchema>;
