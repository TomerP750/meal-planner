import { weekStartDateSchema } from '@mealplanner/shared';

export {
  DAYS_PER_WEEK,
  generateMealPlanSchema,
  type GenerateMealPlanDto,
  type MealPlanByWeekDto,
  type MealPlanDayDto,
  type MealPlanDto,
  type NutritionValues,
  type PlannedMealItemDto,
  type PlannedMealDto,
  rateMealSchema,
  type RateMealDto,
  swapMealSchema,
  type SwapMealDto,
} from '@mealplanner/shared';

/** The :weekStartDate route param: a real calendar date (YYYY-MM-DD) that falls on a Sunday. */
export const weekStartDateParamSchema = weekStartDateSchema;
