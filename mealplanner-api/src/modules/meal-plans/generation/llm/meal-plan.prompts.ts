import { DAYS_PER_WEEK, mealSlotCount, mealSlotsForDay } from '@mealplanner/shared';
import type { CatalogFood, Prisma } from '../../../../generated/prisma/client';
import {
  MEAL_TEMPLATES_PER_SLOT,
  type GenerationSettings,
  type MealPlanPromptInput,
  type SwapPromptInput,
} from './meal-plan-llm.schemas';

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
- For every slot, write exactly the requested number of different meals. Give each meal a short, plain dish name (for example "Chicken rice bowl"); names must be unique.
- A main meal is usually one protein source, one carbohydrate source and optional extras (vegetables, fats, dairy). Snacks and small meals can be simpler.
- Combine foods the way people really eat them. Prefer simple meals with 2 to 4 foods.
- Aim each meal at its share of the daily targets and of the budget, given in the request. Quantities are approximate: the server adjusts portions afterwards, so choose foods whose mix can reach the targets.
- Each food's "measuredPer" says how it is measured. PER_100G: kcal and macros are per 100 g, and priceQuantity, minPortion, maxPortion and your quantities are in grams. PER_UNIT: all of these are per whole unit (1 egg, 1 slice). "priceIls" is the price of priceQuantity.
- Keep every quantity between the food's minPortion and maxPortion.
- Cheaper foods help the week stay within budget; prefer them when the budget is tight.`;

/** The user message: this week's slots, each meal's share of the targets and budget, and the foods. */
export function buildUserPrompt({
  settings,
  foods,
  mealPreferences: { likedMealNames, dislikedMealNames },
  favoriteFoodNames,
  mealNamesToAvoid = [],
  overBudgetWeeklyCost,
}: MealPlanPromptInput): string {
  const slots = mealSlotsForDay(settings.mealsPerDay, settings.includeSnack);

  const mealsPerDay = mealSlotCount(settings.mealsPerDay, settings.includeSnack);
  const mealBudget = calculateMealBudget(settings);

  return [
    `Write ${MEAL_TEMPLATES_PER_SLOT[settings.varietyStyle]} different meals for each slot: ${slots.join(', ')}.`,
    `Diet: ${settings.dietType}. Every listed food fits it.`,
    `Each meal's share: ${Math.round(settings.targetKcal / mealsPerDay)} kcal, ` +
      `${Math.round(settings.proteinG / mealsPerDay)} g protein, ${Math.round(settings.carbsG / mealsPerDay)} g carbs, ` +
      `${Math.round(settings.fatG / mealsPerDay)} g fat, about ${mealBudget.toFixed(2)} ILS.`,
    ...describeLikedMeals(
      likedMealNames,
      'When the foods and budget allow, include at most one of them per slot, where it fits the time of day. ' +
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

/**
 * The user message for swapping one meal: the slot, the meal it replaces, and what the
 * day still needs once its other meals (which stay as they are) are counted.
 */
export function buildSwapUserPrompt({
  settings,
  foods,
  mealPreferences: { likedMealNames, dislikedMealNames },
  favoriteFoodNames,
  slot,
  replacedMealName,
  restOfDayTotals,
}: SwapPromptInput): string {
  const stillNeeded = {
    kcal: remainingAmount(settings.targetKcal, restOfDayTotals.kcal),
    proteinG: remainingAmount(settings.proteinG, restOfDayTotals.proteinG),
    carbsG: remainingAmount(settings.carbsG, restOfDayTotals.carbsG),
    fatG: remainingAmount(settings.fatG, restOfDayTotals.fatG),
  };
  const replacedMealLine = replacedMealName
    ? [`It replaces "${replacedMealName}"; do not repeat it or a close variation of it.`]
    : [];

  return [
    `Write 1 meal for the ${slot} slot.`,
    ...replacedMealLine,
    ...describeLikedMeals(likedMealNames, 'You may write one of them if it fits this slot.'),
    ...describeDislikedMeals(dislikedMealNames),
    ...describeFavoriteFoods(favoriteFoodNames),
    `The rest of this day already has ${Math.round(restOfDayTotals.kcal)} kcal, ` +
      `${Math.round(restOfDayTotals.proteinG)} g protein, ${Math.round(restOfDayTotals.carbsG)} g carbs, ` +
      `${Math.round(restOfDayTotals.fatG)} g fat.`,
    `This meal should bring the day to its targets: about ${stillNeeded.kcal} kcal, ${stillNeeded.proteinG} g protein, ` +
      `${stillNeeded.carbsG} g carbs, ${stillNeeded.fatG} g fat, and about ${calculateMealBudget(settings).toFixed(2)} ILS.`,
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

// Each meal's even share of the weekly budget, which the server enforces for the week.
function calculateMealBudget(settings: GenerationSettings): Prisma.Decimal {
  const mealsPerDay = mealSlotCount(settings.mealsPerDay, settings.includeSnack);
  return settings.weeklyBudget.div(DAYS_PER_WEEK * mealsPerDay);
}

// What is left of a daily target, never below 0 when the other meals already reach it.
function remainingAmount(dailyTarget: number, alreadyPlanned: number): number {
  return Math.max(0, Math.round(dailyTarget - alreadyPlanned));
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
