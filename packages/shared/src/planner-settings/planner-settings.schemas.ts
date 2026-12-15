import { z } from 'zod';
import { moneySchema } from '../common/money.schemas';
import { foodsToAvoidSchema } from '../foods/foods.schemas';
import {
  nutritionTargetsFieldsSchema,
  type NutritionTargetsDto,
} from '../nutrition-targets/nutrition-targets.schemas';
import { DIET_TYPES, VARIETY_STYLES, type MealSlot } from '../planner/enums';

// Onboarding step 4 (eating style) and step 6 (weekly budget).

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

export const plannerSettingsSchema = z.strictObject({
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
  // ILS for one person for the whole week, a decimal string (PRD FR-4).
  weeklyBudget: moneySchema,
});

export type PlannerSettingsDto = z.infer<typeof plannerSettingsSchema>;

// Settings that onboarding never asks for; they start with a default and are
// changed only from the settings screen.
const settingsOnlyFieldsSchema = z.strictObject({
  // Generate the coming week's plan automatically (PRD FR-12). Off after sign-up.
  isAutoGenerateEnabled: z.boolean(),
});

// Foods to avoid (onboarding step 5) as stored on the settings, with the same rules
// sign-up uses. A list sent on update replaces the whole stored list.
const avoidedFoodsFieldsSchema = z.strictObject({
  avoidedAllergens: foodsToAvoidSchema.shape.allergens,
  avoidedCatalogFoodIds: foodsToAvoidSchema.shape.catalogFoodIds,
});

// After sign-up, the settings also hold the goal and daily targets (onboarding
// step 3) and foods to avoid (step 5), which sign-up still sends as their own
// steps, and the settings-only fields.
export type PlannerSettingsResponse = PlannerSettingsDto &
  NutritionTargetsDto &
  z.infer<typeof avoidedFoodsFieldsSchema> &
  z.infer<typeof settingsOnlyFieldsSchema>;

// Editing after sign-up: the client sends only what changed, with the same field
// rules. The API checks the macros against the calories after merging with the
// stored targets, since a single changed value can break the sum.
export const updatePlannerSettingsSchema = z
  .strictObject({
    ...plannerSettingsSchema.shape,
    ...nutritionTargetsFieldsSchema.shape,
    ...avoidedFoodsFieldsSchema.shape,
    ...settingsOnlyFieldsSchema.shape,
  })
  .partial();

export type UpdatePlannerSettingsDto = z.infer<typeof updatePlannerSettingsSchema>;
