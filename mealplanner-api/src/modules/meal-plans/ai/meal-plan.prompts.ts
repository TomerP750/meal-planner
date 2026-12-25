import { DAYS_PER_WEEK, mealTimeCount, mealTimesForDay } from '@mealplanner/shared';
import type { CatalogFood, MealTime, Prisma, VarietyStyle } from '../../../generated/prisma/client';
import type { MealPreferences } from '../meal-feedback/meal-feedback.service';
import type { NutritionValues } from '../meal-plans.schemas';
import type { GenerationSettings } from '../meal-plans.types';

export const DIFFERENT_MEALS_PER_MEAL_TIME: Record<VarietyStyle, number> = {
  MEAL_PREP: 2,
  VARIETY: 4,
};

export type MealPlanPromptInput = {
  settings: GenerationSettings;
  foods: CatalogFood[];
  mealPreferences: MealPreferences;
  favoriteFoodNames: string[];
  mealNamesToAvoid?: string[];
  overBudgetWeeklyCost?: Prisma.Decimal;
};

export type SwapPromptInput = Omit<MealPlanPromptInput, 'mealNamesToAvoid'> & {
  mealTime: MealTime;
  replacedMealName: string | null;
  replacedMealNutrition: NutritionValues;
};

export const SYSTEM_PROMPT = `You are an expert sports nutritionist and meal planner. You design everyday meals that help people reach their nutrition targets, using a fixed list of foods.

Rules:
- Use only foods from the food list, referenced by their id. Copy ids exactly; never invent foods or ids.
- Fit each meal to its time of day:
  - BREAKFAST: about 08:00
  - MID_MORNING: about 10:30
  - LUNCH: about 13:00
  - AFTERNOON: about 16:00
  - DINNER: about 19:00
  - EVENING: about 21:30, a late meal
  - SNACK: any time between meals
- For every mealtime, write exactly the requested number of different meals. Give each meal a short, plain dish name (for example "Chicken rice bowl"); names must be unique.
- A main meal is usually one protein source, one carbohydrate source and optional extras (vegetables, fats, dairy). Snacks and small meals can be simpler.
- Combine foods the way people really eat them. Prefer simple meals with 2 to 4 foods.
- Aim each meal at its share of the daily targets and of the budget, given in the request. Quantities are approximate: the server adjusts portions afterwards, so choose foods whose mix can reach the targets.
- Each food's "measuredPer" says how it is measured. PER_100G: kcal and macros are per 100 g, and priceQuantity, minPortion, maxPortion and your quantities are in grams. PER_UNIT: all of these are per whole unit (1 egg, 1 slice). "priceIls" is the price of priceQuantity.
- Keep every quantity between the food's minPortion and maxPortion.
- Cheaper foods help the week stay within budget; prefer them when the budget is tight.`;

/** The user message: this week's mealtimes, each meal's share of the targets and budget, and the foods. */
export function buildUserPrompt({
  settings,
  foods,
  mealPreferences: { likedMealNames, dislikedMealNames },
  favoriteFoodNames,
  mealNamesToAvoid = [],
  overBudgetWeeklyCost,
}: MealPlanPromptInput): string {
  const mealTimes = mealTimesForDay(settings.mealsPerDay, settings.includeSnack);

  const mealsPerDay = mealTimeCount(settings.mealsPerDay, settings.includeSnack);
  const mealBudget = calculateMealBudget(settings);

  return [
    `Write ${DIFFERENT_MEALS_PER_MEAL_TIME[settings.varietyStyle]} different meals for each mealtime: ${mealTimes.join(', ')}.`,
    `Diet: ${settings.dietType}. Every listed food fits it.`,
    `Each meal's share: ${Math.round(settings.targetKcal / mealsPerDay)} kcal, ` +
      `${Math.round(settings.proteinG / mealsPerDay)} g protein, ${Math.round(settings.carbsG / mealsPerDay)} g carbs, ` +
      `${Math.round(settings.fatG / mealsPerDay)} g fat, about ${mealBudget.toFixed(2)} ILS.`,
    ...describeLikedMeals(
      likedMealNames,
      'When the foods and budget allow, include at most one of them per mealtime, where it fits the time of day. ' +
        'Make the other meals new.',
    ),
    ...describeDislikedMeals(dislikedMealNames),
    ...describeFavoriteFoods(favoriteFoodNames),
    ...describeMealsToAvoid(mealNamesToAvoid),
    ...describeBudgetOverrun(overBudgetWeeklyCost, settings.weeklyBudget),
    '',
    'Foods (JSON):',
    JSON.stringify(foods.map(toPromptFood)),
  ].join('\n');
}

/** The user message for swapping one meal: the mealtime, and the meal it replaces with its nutrition. */
export function buildSwapUserPrompt({
  settings,
  foods,
  mealPreferences: { likedMealNames, dislikedMealNames },
  favoriteFoodNames,
  mealTime,
  replacedMealName,
  replacedMealNutrition,
  overBudgetWeeklyCost,
}: SwapPromptInput): string {
  const replacedMealLine = replacedMealName
    ? [`It replaces "${replacedMealName}"; do not repeat it or a close variation of it.`]
    : [];

  return [
    `Write 1 meal for ${mealTime}.`,
    ...replacedMealLine,
    ...describeLikedMeals(likedMealNames, 'You may write one of them if it fits this mealtime.'),
    ...describeDislikedMeals(dislikedMealNames),
    ...describeFavoriteFoods(favoriteFoodNames),
    `Match the replaced meal's nutrition: ${Math.round(replacedMealNutrition.kcal)} kcal, ` +
      `${Math.round(replacedMealNutrition.proteinG)} g protein, ${Math.round(replacedMealNutrition.carbsG)} g carbs, ` +
      `${Math.round(replacedMealNutrition.fatG)} g fat. It should cost about ${calculateMealBudget(settings).toFixed(2)} ILS.`,
    ...describeSwapBudgetOverrun(overBudgetWeeklyCost, settings.weeklyBudget),
    `Diet: ${settings.dietType}. Every listed food fits it.`,
    '',
    'Foods (JSON):',
    JSON.stringify(foods.map(toPromptFood)),
  ].join('\n');
}

// A retry: the server sizes portions by calories, so only cheaper foods lower the cost.
function describeBudgetOverrun(weeklyCost: Prisma.Decimal | undefined, weeklyBudget: Prisma.Decimal): string[] {
  if (!weeklyCost) {
    return [];
  }
  return [
    `Your last plan cost ${weeklyCost.toFixed(2)} ILS for the week, over the ${weeklyBudget.toFixed(2)} ILS budget. ` +
      'Write a cheaper week: use cheaper foods, and less of the expensive ones.',
  ];
}

function describeSwapBudgetOverrun(weeklyCost: Prisma.Decimal | undefined, weeklyBudget: Prisma.Decimal): string[] {
  if (!weeklyCost) {
    return [];
  }
  return [
    `Your last meal brought the week to ${weeklyCost.toFixed(2)} ILS, over the ${weeklyBudget.toFixed(2)} ILS budget. ` +
      'Write a cheaper meal: use cheaper foods, and less of the expensive ones.',
  ];
}

// Each meal's even share of the weekly budget, which the server enforces for the week.
function calculateMealBudget(settings: GenerationSettings): Prisma.Decimal {
  const mealsPerDay = mealTimeCount(settings.mealsPerDay, settings.includeSnack);
  return settings.weeklyBudget.div(DAYS_PER_WEEK * mealsPerDay);
}

// Regenerate only: without the old names, the same settings and foods tend to give the same meals.
function describeMealsToAvoid(mealNames: string[]): string[] {
  if (mealNames.length === 0) {
    return [];
  }
  const uniqueNames = [...new Set(mealNames)];
  return [
    `The user wants a different plan. Do not repeat these meals or close variations of them: ${uniqueNames.join(', ')}.`,
  ];
}

function describeLikedMeals(mealNames: string[], instruction: string): string[] {
  if (mealNames.length === 0) {
    return [];
  }
  return [`The user likes these meals: ${mealNames.join(', ')}. ${instruction}`];
}

function describeDislikedMeals(mealNames: string[]): string[] {
  if (mealNames.length === 0) {
    return [];
  }
  return [
    `The user dislikes these meals: ${mealNames.join(', ')}. Do not write them or close variations of them.`,
  ];
}

function describeFavoriteFoods(foodNames: string[]): string[] {
  if (foodNames.length === 0) {
    return [];
  }
  return [
    `The user's favorite foods: ${foodNames.join(', ')}. Use them more often than similar foods, ` +
      'when they fit the meal, its targets and the budget.',
  ];
}

// Only the columns the model needs, so internal fields never reach the prompt.
function toPromptFood(food: CatalogFood) {
  return {
    id: food.id,
    name: food.name,
    category: food.category,
    measuredPer: food.measuredPer,
    kcal: food.kcal,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    priceIls: food.estimatedPrice.toNumber(),
    priceQuantity: food.estimatedPriceQuantity,
    minPortion: food.minPortion,
    maxPortion: food.maxPortion,
  };
}
