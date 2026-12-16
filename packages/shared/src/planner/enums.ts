// Planner enums shared by the API and the web app.
// Values are stable codes; display labels live in the web app only.
// Each list must match its Prisma enum in mealplanner-api/prisma/schema/*.prisma.

export const GOAL_TYPES = ['LOSE_FAT', 'MAINTAIN', 'GAIN_MUSCLE'] as const;
export type GoalType = (typeof GOAL_TYPES)[number];

export const DIET_TYPES = [
  'OMNIVORE',
  'VEGETARIAN',
  'VEGAN',
  'PESCATARIAN',
] as const;
export type DietType = (typeof DIET_TYPES)[number];

export const VARIETY_STYLES = ['MEAL_PREP', 'VARIETY'] as const;
export type VarietyStyle = (typeof VARIETY_STYLES)[number];

export const ACTIVITY_LEVELS = [
  'SEDENTARY',
  'LIGHT',
  'MODERATE',
  'ACTIVE',
  'VERY_ACTIVE',
] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const EQUATION_OPTIONS = ['MALE', 'FEMALE'] as const;
export type EquationOption = (typeof EQUATION_OPTIONS)[number];

export const FOOD_CATEGORIES = [
  'PROTEIN',
  'CARBOHYDRATE',
  'DAIRY',
  'FAT',
  'FRUIT_VEGETABLE',
  'OTHER',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

// PER_100G: amounts in grams. PER_UNIT: amounts in whole units (1 egg, 1 slice).
export const NUTRITION_BASES = ['PER_100G', 'PER_UNIT'] as const;
export type NutritionBasis = (typeof NUTRITION_BASES)[number];

// Allergen groups a catalog food can contain; users pick which to avoid.
export const ALLERGENS = [
  'GLUTEN',
  'MILK',
  'EGGS',
  'PEANUTS',
  'TREE_NUTS',
  'FISH',
  'SHELLFISH',
  'SOY',
  'SESAME',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

// The server's check of a meal plan against its targets and budget (PRD FR-6).
// MEETS_TARGETS: every day within tolerance and the week within budget.
// MISSES_TARGETS: must be shown with a clear label that it misses its targets.
export const MEAL_PLAN_STATUSES = ['MEETS_TARGETS', 'MISSES_TARGETS'] as const;
export type MealPlanStatus = (typeof MEAL_PLAN_STATUSES)[number];

// Time-of-day slots, in day order. See mealSlotsForDay for which a day uses.
export const MEAL_SLOTS = [
  'BREAKFAST',
  'MID_MORNING',
  'LUNCH',
  'AFTERNOON',
  'DINNER',
  'EVENING',
  'SNACK',
] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];
