import { MEAL_SLOTS } from '@mealplanner/shared';
import { z } from 'zod';

// What the LLM answers when asked for a week's meals (structured output). The model is
// sent this schema as JSON Schema, and AiService.generateObject() validates its answer
// with it, throwing AiOutputError when it does not match. The .describe() texts reach
// the model as field descriptions.
//
// The LLM writes meal templates per slot, not 7 full days: the server fits the portions
// to the targets and lays the templates out across the week. Only shape is checked
// here; whether the foods exist and suit the slot is checked by the generator.

// Column PlannedMeal.name is VarChar(100).
export const MEAL_NAME_MAX_LENGTH = 100;
const ITEMS_PER_MEAL_MAX = 5;

const foodKeySchema = z
  .string()
  .regex(/^f\d+$/)
  .describe('The key of a food from the food table, for example "f12". Only keys from the table.');

const mealTemplateItemSchema = z.strictObject({
  foodKey: foodKeySchema,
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
