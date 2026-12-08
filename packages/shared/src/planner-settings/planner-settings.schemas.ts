import { z } from 'zod';
import { DIET_TYPES, MACRO_EMPHASES, VARIETY_STYLES } from '../planner/enums';

// Onboarding step 4: eating style.

export const MEALS_PER_DAY = { min: 3, max: 6 } as const;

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
