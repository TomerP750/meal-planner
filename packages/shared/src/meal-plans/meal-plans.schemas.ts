// Meal plan constants and requests. Response types are in meal-plans.responses.ts.
import { z } from 'zod';
import { MEAL_RATINGS } from '../planner/enums';
import { isWeekStartDate } from './week-dates';

export const DAYS_PER_WEEK = 7;

/** A week's first day: a real calendar date (YYYY-MM-DD) that falls on a Sunday. */
// Called through a lambda because week-dates.ts imports DAYS_PER_WEEK from this file.
export const weekStartDateSchema = z.iso
  .date()
  .refine((isoDate) => isWeekStartDate(isoDate), { message: 'weekStartDate must be a Sunday' });

/** Generate a plan for one week from the user's current planner settings. */
export const generateMealPlanSchema = z.strictObject({
  weekStartDate: weekStartDateSchema,
});
export type GenerateMealPlanDto =z.infer<typeof generateMealPlanSchema>;

/** Swap a meal. `today` is the user's local date (YYYY-MM-DD): the server doesn't know their time zone. */
export const swapMealSchema = z.strictObject({
  today: z.iso.date(),
});
export type SwapMealDto = z.infer<typeof swapMealSchema>;

/** Like or dislike a meal; NEUTRAL takes a like or dislike back. */
export const rateMealSchema = z.strictObject({
  rating: z.enum(MEAL_RATINGS),
});
export type RateMealDto = z.infer<typeof rateMealSchema>;
