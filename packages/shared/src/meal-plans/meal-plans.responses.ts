import type {
  DietType,
  FoodCategory,
  GoalType,
  MealRating,
  MealTime,
  NutritionBasis,
  VarietyStyle,
} from '../planner/enums';

// Meal plans as the API returns them.
//
// Totals and costs are calculated by the server from each item's snapshot and are
// not rounded; the web app rounds for display only. Money is a decimal string.

/** Calories and macros eaten, in kcal and grams. */
export type NutritionValues = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

/** One food in a meal. kcal and macros are per 100 g or per unit (see measuredPer). */
export type PlannedMealItemDto = {
  id: string;
  /** Null when the catalog food was deleted; the snapshot below still holds. */
  catalogFoodId: string | null;
  name: string;
  category: FoodCategory;
  measuredPer: NutritionBasis;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** ILS for priceQuantity grams or units. */
  price: string;
  priceQuantity: number;
  /** Grams for PER_100G foods, units for PER_UNIT foods. */
  quantity: number;
  totals: NutritionValues;
  cost: string;
};

export type PlannedMealDto = {
  id: string;
  mealTime: MealTime;
  name: string | null;
  /** The "eaten" checkbox. */
  isConsumed: boolean;
  /** The user's rating of this dish, by its name; NEUTRAL when they have not rated it. */
  rating: MealRating;
  items: PlannedMealItemDto[];
  totals: NutritionValues;
  cost: string;
};

export type MealPlanDayDto = {
  /** 0 = Sunday … 6 = Saturday. */
  dayIndex: number;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  meals: PlannedMealDto[];
  totals: NutritionValues;
  cost: string;
};

/** A plan in the saved plans list (GET /api/planner/meal-plans). */
export type MealPlanSummaryDto = {
  id: string;
  /** ISO date of the week's Sunday, YYYY-MM-DD. */
  weekStartDate: string;
  /** ISO 8601; null while the plan is a draft. */
  savedAt: string | null;
  goalType: GoalType;
  weeklyBudget: string;
};

/** A whole plan (GET /api/planner/meal-plans/:id). Targets are the daily ones it was built for. */
export type MealPlanDto =MealPlanSummaryDto & {
  targets: NutritionValues;
  mealsPerDay: number;
  includeSnack: boolean;
  dietType: DietType;
  varietyStyle: VarietyStyle;
  days: MealPlanDayDto[];
  weeklyTotals: NutritionValues;
  weeklyCost: string;
};

/**
 * The plan for one week (GET /api/planner/meal-plans/week/:weekStartDate).
 * mealPlan is null when the user has no plan for that week: an expected state, not a 404.
 */
export type WeeklyMealPlanDto = {
  mealPlan: MealPlanDto | null;
};
