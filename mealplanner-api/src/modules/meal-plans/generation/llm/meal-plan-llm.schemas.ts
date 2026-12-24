import { z } from 'zod';
import type { CatalogFood, MealSlot, PlannerSettings, Prisma, VarietyStyle } from '../../../../generated/prisma/client';
import type { NutritionTotals } from '../../meal-plans.schemas';

// The contract of the meal plan LLM call: what the prompt is built from, and the shape
// of the answer.

// ---- Input ----

/** Different meals the LLM writes for each slot; the server rotates them over the week. */
export const MEAL_TEMPLATES_PER_SLOT: Record<VarietyStyle, number> = {
  MEAL_PREP: 2,
  VARIETY: 4,
};

/**
 * The planner settings a generated plan depends on. Settings fields only, so the user's
 * id, account and body measurements never reach the LLM (PRD FR-7).
 */
export type GenerationSettings = Pick<
  PlannerSettings,
  | 'targetKcal'
  | 'proteinG'
  | 'carbsG'
  | 'fatG'
  | 'mealsPerDay'
  | 'includeSnack'
  | 'dietType'
  | 'varietyStyle'
  | 'weeklyBudget'
>;

/** Dishes the user rated, by name. Neutral ratings are left out. */
export type MealPreferences = {
  likedMealNames: string[];
  dislikedMealNames: string[];
};

/** What the user prompt is built from. */
export type MealPlanPromptInput = {
  settings: GenerationSettings;
  foods: CatalogFood[];
  mealPreferences: MealPreferences;
  /** The user's favorites among `foods`. */
  favoriteFoodNames: string[];
  /** Regenerate: the current plan's meal names, so the new plan does not repeat them. */
  mealNamesToAvoid?: string[];
  /** A retry: what the last answer's week cost, which was over the budget. */
  overBudgetWeeklyCost?: Prisma.Decimal;
};

/** What the swap prompt is built from: one slot of one day, and the rest of that day. */
export type SwapPromptInput = {
  settings: GenerationSettings;
  foods: CatalogFood[];
  mealPreferences: MealPreferences;
  /** The user's favorites among `foods`. */
  favoriteFoodNames: string[];
  slot: MealSlot;
  /** The meal being replaced; null for a meal without a name (for example from the seed). */
  replacedMealName: string | null;
  /** Calories and macros of the day's other meals, which stay as they are. */
  restOfDayTotals: NutritionTotals;
};

// ---- Output ----

// What the LLM answers (structured output). The schemas are built per request, from
// what the model was offered: food ids and slots become enums, so the JSON Schema sent
// to the model lists the only values it may use. AiService.generateObject() validates
// the answer with the same schema (including the refinements the JSON Schema cannot
// express, such as meals per slot) and throws AiOutputError when it does not match.
// The .describe() texts reach the model as field descriptions.
//
// The LLM writes meal templates per slot, not 7 full days: the server calculates the portions
// to the targets and lays the templates out across the week. Quantities are only
// checked to be positive: calculatePortions clamps them to each food's own min and max.

/** What the LLM was offered, which its answer may only use. */
type MealTemplateChoices = {
  /** Ids of the foods sent in the prompt. */
  offeredFoodIds: string[];
  /** The user's slots for a day, in order. */
  slots: MealSlot[];
  /** How many different meals each slot needs. */
  mealsPerSlot: number;
};

// Column PlannedMeal.name is VarChar(100).
export const MEAL_NAME_MAX_LENGTH = 100;
const ITEMS_PER_MEAL_MAX = 5;

function buildMealTemplateSchema(offeredFoodIds: string[], slots: MealSlot[]) {
  return z.strictObject({
    slot: z.enum(slots).describe('The meal slot this meal is for.'),
    name: z.string().min(1).max(MEAL_NAME_MAX_LENGTH).describe('A short dish name, for example "Chicken rice bowl".'),
    items: z
      .array(
        z.strictObject({
          foodId: z.enum(offeredFoodIds).describe('The id of a food from the food list.'),
          quantity: z
            .number()
            .positive()
            .describe('Grams for foods measured per 100 g, whole or half units for foods measured per unit.'),
        }),
      )
      .min(1)
      .max(ITEMS_PER_MEAL_MAX)
      .describe('The foods in this meal.'),
  });
}

/** The answer to a week request: exactly `mealsPerSlot` meals for every one of the user's slots. */
export function buildMealTemplatesSchema({ offeredFoodIds, slots, mealsPerSlot }: MealTemplateChoices) {
  return z.strictObject({
    meals: z
      .array(buildMealTemplateSchema(offeredFoodIds, slots))
      .min(1)
      .describe('The requested number of different meals for every slot.')
      .superRefine((meals, context) => {
        for (const slot of slots) {
          const mealCount = meals.filter((meal) => meal.slot === slot).length;
          if (mealCount !== mealsPerSlot) {
            context.addIssue({ code: 'custom', message: `${slot} has ${mealCount} meals; write exactly ${mealsPerSlot}.` });
          }
        }
      }),
  });
}

export type GeneratedMealTemplates = z.infer<ReturnType<typeof buildMealTemplatesSchema>>;
export type GeneratedMealTemplate = GeneratedMealTemplates['meals'][number];

/**
 * The answer to a swap: one meal for the given slot. Structured output needs an object
 * at the root, so the meal is wrapped.
 */
export function buildSwappedMealSchema(offeredFoodIds: string[], slot: MealSlot) {
  return z.strictObject({
    meal: buildMealTemplateSchema(offeredFoodIds, [slot]).describe('The one new meal for the requested slot.'),
  });
}

export type SwappedMeal = z.infer<ReturnType<typeof buildSwappedMealSchema>>;
