import { isWeekStartDate } from '@mealplanner/shared';
import { z } from 'zod';

export {
  DAYS_PER_WEEK,
  type MealPlanDayDto,
  type MealPlanDto,
  type MealPlanSummaryDto,
  type NutritionTotals,
  type PlannedMealItemDto,
  type PlannedMealDto,
  type WeeklyMealPlanDto,
} from '@mealplanner/shared';

/** The :weekStartDate route param: a real calendar date (YYYY-MM-DD) that falls on a Sunday. */
export const weekStartDateParamSchema = z.iso
  .date()
  .refine(isWeekStartDate, { message: 'weekStartDate must be a Sunday' });
