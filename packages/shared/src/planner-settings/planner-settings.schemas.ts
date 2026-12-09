import { z } from 'zod';
import {
  DIET_TYPES,
  MACRO_EMPHASES,
  VARIETY_STYLES,
  type MealSlot,
} from '../planner/enums';

// Onboarding step 4: eating style.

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

/**
 * A day's meal slots in order, snack last when included. mealEmphases has
 * one entry per slot, in this order. Throws for meals outside 3–6.
 */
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

export const plannerSettingsSchema = z
  .strictObject({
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
    // One per meal slot, in day order, snack last when included.
    mealEmphases: z.array(z.enum(MACRO_EMPHASES)),
    dietType: z.enum(DIET_TYPES, { error: 'Choose a diet type' }),
    varietyStyle: z.enum(VARIETY_STYLES, { error: 'Choose a variety style' }),
  })
  .refine(
    (s) => s.mealEmphases.length === mealSlotCount(s.mealsPerDay, s.includeSnack),
    { error: 'Choose an emphasis for every meal', path: ['mealEmphases'] },
  );

export type PlannerSettingsInput = z.infer<typeof plannerSettingsSchema>;
