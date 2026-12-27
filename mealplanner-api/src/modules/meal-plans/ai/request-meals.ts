import { mealTimesForDay } from '@mealplanner/shared';
import type { AiService } from '@nestjs/ai';
import {
  buildGeneratedMealsSchema,
  type GeneratedMeal,
} from './meal-plan-llm.schemas';
import {
  buildSwapPrompt,
  buildWeekPrompt,
  MEAL_OPTIONS_PER_MEAL_TIME,
  SYSTEM_PROMPT,
  type MealPlanPromptData,
  type SwapPromptData,
} from './meal-plan.prompts';

// How many times to ask while the week is over budget: the first try and 2 retries.
export const MAX_ATTEMPTS = 3;

// LLM failures (503 / 502) are answered by AiExceptionFilter.
export async function requestGeneratedMeals(
  ai: AiService,
  input: MealPlanPromptData,
): Promise<GeneratedMeal[]> {
  const { settings, foods } = input;
  const { object } = await ai.generateObject({
    schema: buildGeneratedMealsSchema(
      foods.map(({ id }) => id),
      mealTimesForDay(settings.mealsPerDay, settings.includeSnack),
      MEAL_OPTIONS_PER_MEAL_TIME[settings.varietyStyle],
    ),
    schemaName: 'meal_templates',
    instructions: SYSTEM_PROMPT,
    prompt: buildWeekPrompt(input),
    label: 'generate-meal-plan',
  });
  return object.meals;
}

export async function requestSwappedMeal(
  ai: AiService,
  input: SwapPromptData,
): Promise<GeneratedMeal> {
  const { object } = await ai.generateObject({
    schema: buildGeneratedMealsSchema(
      input.foods.map(({ id }) => id),
      [input.mealTime],
      1,
    ),
    schemaName: 'swapped_meal',
    instructions: SYSTEM_PROMPT,
    prompt: buildSwapPrompt(input),
    label: 'swap-meal',
  });
  return object.meals[0];
}
