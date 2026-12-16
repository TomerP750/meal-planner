import type {
  DietType,
  FoodCategory,
  GoalType,
  MealPlanStatus,
  MealSlot,
  NutritionBasis,
  VarietyStyle,
} from '../planner/enums';

// Meal plans as the API returns them. Plans are created by the server (seed now,
// LLM generation later), so there are no request body schemas yet.
//
// Totals and costs are calculated by the server from each item's snapshot and are
// not rounded; the web app rounds for display only. Money is a decimal string.

export const DAYS_PER_WEEK = 7;

/** Calories and macros eaten, in kcal and grams. */
export type NutritionTotals = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

/** One food in a meal. kcal and macros are per 100 g or per unit (see measuredPer). */
export type PlannedMealItemResponse = {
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
  totals: NutritionTotals;
  cost: string;
};

export type PlannedMealResponse = {
  id: string;
  slot: MealSlot;
  name: string | null;
  preparationSteps: string[];
  items: PlannedMealItemResponse[];
  totals: NutritionTotals;
  cost: string;
};

export type MealPlanDayResponse = {
  /** 0 = Sunday … 6 = Saturday. */
  dayIndex: number;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  meals: PlannedMealResponse[];
  totals: NutritionTotals;
  cost: string;
};

/** A plan in the saved plans list (GET /api/planner/meal-plans). */
export type MealPlanSummaryResponse = {
  id: string;
  /** ISO date of the week's Sunday, YYYY-MM-DD. */
  weekStartDate: string;
  status: MealPlanStatus;
  /** ISO 8601; null while the plan is a draft. */
  savedAt: string | null;
  goalType: GoalType;
  weeklyBudget: string;
};

/** A whole plan (GET /api/planner/meal-plans/:id). Targets are the daily ones it was built for. */
export type MealPlanResponse = MealPlanSummaryResponse & {
  targets: NutritionTotals;
  mealsPerDay: number;
  includeSnack: boolean;
  dietType: DietType;
  varietyStyle: VarietyStyle;
  days: MealPlanDayResponse[];
  weeklyTotals: NutritionTotals;
  weeklyCost: string;
};
