import { MEAL_SLOTS } from '@mealplanner/shared';
import { z } from 'zod';
import type { CatalogFood, MealSlot, PlannerSettings, VarietyStyle } from '../../../generated/prisma/client';
import type { NutritionTotals } from '../meal-plans.schemas';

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

/** What the user prompt is built from. */
export type MealPlanPromptInput = {
  settings: GenerationSettings;
  foods: CatalogFood[];
  /** Regenerate: the current plan's meal names, so the new plan does not repeat them. */
  mealNamesToAvoid?: string[];
};

/** What the swap prompt is built from: one slot of one day, and the rest of that day. */
export type SwapPromptInput = {
  settings: GenerationSettings;
  foods: CatalogFood[];
  slot: MealSlot;
  /** The meal being replaced; null for a meal without a name (for example from the seed). */
  replacedMealName: string | null;
  /** Calories and macros of the day's other meals, which stay as they are. */
  restOfDayTotals: NutritionTotals;
};

// ---- Output ----

// What the LLM answers (structured output). The model is sent this schema as JSON
// Schema, and AiService.generateObject() validates its answer with it, throwing
// AiOutputError when it does not match. The .describe() texts reach the model as field
// descriptions.
//
// The LLM writes meal templates per slot, not 7 full days: the server fits the portions
// to the targets and lays the templates out across the week. Only shape is checked
// here; whether the foods exist and suit the slot is checked by the generator.

// Column PlannedMeal.name is VarChar(100).
export const MEAL_NAME_MAX_LENGTH = 100;
const ITEMS_PER_MEAL_MAX = 5;

const mealTemplateItemSchema = z.strictObject({
  foodId: z.uuid().describe('The id of a food from the food table. Only ids from the table.'),
  quantity: z
    .number()
    .positive()
    .describe('Grams for foods measured per 100 g, whole or half units for foods measured per unit.'),
});

const mealTemplateSchema = z.strictObject({
  slot: z.enum(MEAL_SLOTS).describe('The meal slot this meal is for.'),
  name: z.string().min(1).max(MEAL_NAME_MAX_LENGTH).describe('A short dish name, for example "Chicken rice bowl".'),
  items: z.array(mealTemplateItemSchema).min(1).max(ITEMS_PER_MEAL_MAX).describe('The foods in this meal.'),
});

export const generatedMealTemplatesSchema = z.strictObject({
  meals: z.array(mealTemplateSchema).min(1).describe('The requested number of different meals for every slot.'),
});

export type GeneratedMealTemplates = z.infer<typeof generatedMealTemplatesSchema>;
export type GeneratedMealTemplate = GeneratedMealTemplates['meals'][number];

// Swap answers one meal. Structured output needs an object at the root, so it is wrapped.
export const swappedMealSchema = z.strictObject({
  meal: mealTemplateSchema.describe('The one new meal for the requested slot.'),
});

export type SwappedMeal = z.infer<typeof swappedMealSchema>;
