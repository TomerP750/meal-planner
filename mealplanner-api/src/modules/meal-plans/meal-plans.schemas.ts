import { weekStartDateSchema } from '@mealplanner/shared';

export {
  DAYS_PER_WEEK,
  generateMealPlanSchema,
  type GenerateMealPlanDto,
  type MealPlanDayDto,
  type MealPlanDto,
  type MealPlanSummaryDto,
  type NutritionTotals,
  type PlannedMealItemDto,
  type PlannedMealDto,
  rateMealSchema,
  type RateMealDto,
  type WeeklyMealPlanDto,
} from '@mealplanner/shared';

/** The :weekStartDate route param: a real calendar date (YYYY-MM-DD) that falls on a Sunday. */
export const weekStartDateParamSchema = weekStartDateSchema;
