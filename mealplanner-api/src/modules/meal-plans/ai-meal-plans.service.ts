import { isoDateToUtcDate, mealSlotCount, mealSlotsForDay } from '@mealplanner/shared';
import { AiService } from '@nestjs/ai';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from '../planner-settings/dto/planner-settings.dto';
import { PlannerSettingsService } from '../planner-settings/planner-settings.service';
import type {
  CreateMealPlanData,
  MealPlanWithMeals,
  PlannedMealRef,
  PlannedMealWithItems,
} from './dto/meal-plans.dto';
import {
  buildMealTemplatesSchema,
  buildSwappedMealSchema,
  MEAL_TEMPLATES_PER_SLOT,
  type GeneratedMealTemplates,
  type GenerationSettings,
  type MealPlanPromptInput,
  type SwappedMeal,
  type SwapPromptInput,
} from './generation/meal-plan-llm.schemas';
import { buildMealPlanData, toItemSnapshot } from './generation/meal-plan-builder';
import { buildSwapUserPrompt, buildUserPrompt, SYSTEM_PROMPT } from './generation/meal-plan.prompts';
import { calculatePortions } from './generation/calculate-portions';
import { MealPlansRepository } from './meal-plans.repository';
import type { MealPlanDto, NutritionTotals } from './meal-plans.schemas';
import { calculateItemNutrition, sumNutrition } from './utils/meal-plan-totals.helpers';
import { toMealPlanDto } from './utils/meal-plan-dto.mapper';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';

type BuildWeekPlanInput = {
  userId: string;
  /** The week's Sunday at midnight UTC. */
  weekStartDate: Date;
  /** The current plan's meal names when regenerating, so the LLM writes different ones. */
  mealNamesToAvoid?: string[];
};

/**
 * The meal plan operations that ask the LLM for meals: generate a week, regenerate it,
 * swap one meal. Every route that uses it is rate limited with @LlmRateLimit().
 */
@Injectable()
export class AiMealPlansService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly ai: AiService,
  ) {}

  /**
   * Generates the user's plan for one week with the LLM, from their current planner
   * settings, and stores it as a draft.
   *
   * The LLM writes meal templates per slot; the server calculates their portions for each meal's
   * calorie share, rotates them over the 7 days and saves the plan with its snapshots in
   * one write. Still to build: the weekly budget check, retrying with feedback.
   * @param weekStartDate the week's Sunday as an ISO date (YYYY-MM-DD), already validated.
   * @throws ConflictException when the week already has a plan (regenerate it instead).
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   * LLM call failures (503 / 502) are answered by AiExceptionFilter.
   */
  async generate(userId: string, weekStartDate: string): Promise<MealPlanDto> {
    const weekStart = isoDateToUtcDate(weekStartDate);
    const existingPlan = await this.mealPlansRepository.findByWeekForUser(userId, weekStart);
    if (existingPlan) {
      throw new ConflictException(WEEK_ALREADY_PLANNED_MESSAGE);
    }

    const planData = await this.buildWeekPlan({ userId, weekStartDate: weekStart });
    const plan = await this.mealPlansRepository.create(planData);
    return toMealPlanDto(plan);
  }

  /**
   * Replaces a plan's meals with newly generated ones, from the user's current planner
   * settings. The plan becomes a draft again. Works on drafts and saved plans. All meals
   * are replaced, eaten ones included, and the LLM is told not to repeat the old meals.
   *
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   * LLM call failures (503 / 502) are answered by AiExceptionFilter.
   */
  async regenerate(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }

    const planData = await this.buildWeekPlan({
      userId,
      weekStartDate: plan.weekStartDate,
      mealNamesToAvoid: plan.plannedMeals.flatMap(({ name }) => (name ? [name] : [])),
    });
    const regeneratedPlan = await this.mealPlansRepository.replaceMeals(plan.id, planData);
    return toMealPlanDto(regeneratedPlan);
  }

  /**
   * Replaces one meal with a new one the LLM writes for the same slot (decided
   * 2026-12-16: no list of alternatives, and the day's other meals stay as they are).
   * Works on drafts and saved plans.
   *
   * The LLM writes one meal for the slot, told what the day's other meals already give
   * and what the day still needs. Targets come from the plan's own settings snapshot, so
   * the new meal fits the plan it is in; the foods come from the user's current settings,
   * so a food they avoid now is never offered. The portions are calculated like a generated
   * meal's, and the meal keeps its day, slot and place in the plan.
   * @throws NotFoundException when the meal is not in that plan or the plan belongs to someone else.
   * @throws ConflictException when the meal is already marked as eaten.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   * LLM call failures (503 / 502) are answered by AiExceptionFilter.
   */
  async swapMeal({ userId, mealPlanId, mealId }: PlannedMealRef): Promise<MealPlanDto> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    const meal = plan?.plannedMeals.find(({ id }) => id === mealId);
    if (!plan || !meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    if (meal.isConsumed) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }

    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const { meal: template } = await this.requestSwappedMeal({
      settings: plan,
      foods,
      slot: meal.slot,
      replacedMealName: meal.name,
      restOfDayTotals: calculateRestOfDayTotals(plan, meal),
    });
    const [mealWithPortions] = calculatePortions([template], { foods, mealKcalTarget: calculateMealKcalTarget(plan) });
    const swappedPlan = await this.mealPlansRepository.replaceMeal({
      mealPlanId: plan.id,
      mealId: meal.id,
      meal: { name: mealWithPortions.name, items: mealWithPortions.items.map(toItemSnapshot) },
    });
    return toMealPlanDto(swappedPlan);
  }

  /**
   * Builds a week's plan from the user's current planner settings, without storing it:
   * loads their allowed foods, asks the LLM for meal templates, calculates the portions for each
   * meal's calorie share and lays the meals out over the 7 days. Shared by generate and
   * regenerate.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   */
  private async buildWeekPlan({ userId, weekStartDate, mealNamesToAvoid }: BuildWeekPlanInput): Promise<CreateMealPlanData> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const { meals: templates } = await this.requestMealTemplates({ settings, foods, mealNamesToAvoid });
    const mealsWithPortions = calculatePortions(templates, { foods, mealKcalTarget: calculateMealKcalTarget(settings) });
    return buildMealPlanData({ userId, weekStartDate, settings, mealsWithPortions });
  }

  /**
   * The catalog foods the user's diet allows, minus their avoided allergens and foods.
   * @throws UnprocessableEntityException when they cannot make meals.
   */
  private async findAllowedFoods(settings: PlannerSettingsWithAvoidedFoods): Promise<CatalogFood[]> {
    const foods = await this.foodsService.listAllowedForPlanning({
      dietType: settings.dietType,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    return foods;
  }

  /**
   * Asks the LLM for one meal for the slot, with an answer schema that allows only the
   * offered foods and that slot. Its failures are answered by AiExceptionFilter.
   */
  private async requestSwappedMeal(input: SwapPromptInput): Promise<SwappedMeal> {
    const { object } = await this.ai.generateObject({
      schema: buildSwappedMealSchema(
        input.foods.map(({ id }) => id),
        input.slot,
      ),
      schemaName: 'swapped_meal',
      instructions: SYSTEM_PROMPT,
      prompt: buildSwapUserPrompt(input),
      label: 'swap-meal',
    });
    return object;
  }

  /**
   * Asks the LLM for the week's meal templates, with an answer schema that allows only the
   * offered foods and the user's slots. Its failures are answered by AiExceptionFilter.
   */
  private async requestMealTemplates(input: MealPlanPromptInput): Promise<GeneratedMealTemplates> {
    const { settings, foods } = input;
    const { object } = await this.ai.generateObject({
      schema: buildMealTemplatesSchema({
        offeredFoodIds: foods.map(({ id }) => id),
        slots: mealSlotsForDay(settings.mealsPerDay, settings.includeSnack),
        mealsPerSlot: MEAL_TEMPLATES_PER_SLOT[settings.varietyStyle],
      }),
      schemaName: 'meal_templates',
      instructions: SYSTEM_PROMPT,
      prompt: buildUserPrompt(input),
      label: 'generate-meal-plan',
    });
    return object;
  }
}

// Each meal's even share of the daily calories (PRD FR-6).
function calculateMealKcalTarget(settings: GenerationSettings): number {
  return settings.targetKcal / mealSlotCount(settings.mealsPerDay, settings.includeSnack);
}

// Calories and macros of the other meals on the swapped meal's day.
function calculateRestOfDayTotals(plan: MealPlanWithMeals, swappedMeal: PlannedMealWithItems): NutritionTotals {
  const otherItems = plan.plannedMeals
    .filter(({ id, dayIndex }) => dayIndex === swappedMeal.dayIndex && id !== swappedMeal.id)
    .flatMap(({ items }) => items);
  return sumNutrition(otherItems.map(calculateItemNutrition));
}

// A plan needs at least one protein and one carbohydrate food (PRD FR-5).
function assertFoodsCanMakeMeals(foods: CatalogFood[]): void {
  const categories = new Set(foods.map(({ category }) => category));
  if (!categories.has('PROTEIN') || !categories.has('CARBOHYDRATE')) {
    throw new UnprocessableEntityException(NOT_ENOUGH_FOODS_MESSAGE);
  }
}
