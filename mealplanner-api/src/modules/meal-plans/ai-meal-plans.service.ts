import { isoDateToUtcDate, mealSlotCount, mealSlotsForDay } from '@mealplanner/shared';
import { AiService } from '@nestjs/ai';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithAvoidedFoods } from '../planner-settings/dto/planner-settings.dto';
import { PlannerSettingsService } from '../planner-settings/planner-settings.service';
import type { MealRef } from './dto/meal-item.dto';
import type { NewMealPlan } from './dto/meal-plan.dto';
import {
  buildMealTemplatesSchema,
  buildSwappedMealSchema,
  MEAL_TEMPLATES_PER_SLOT,
  type GeneratedMealTemplates,
  type GenerationSettings,
  type MealPlanPromptInput,
  type SwappedMeal,
  type SwapPromptInput,
} from './llm/meal-plan-llm.schemas';
import { buildSwapUserPrompt, buildUserPrompt, SYSTEM_PROMPT } from './llm/meal-plan.prompts';
import { calculatePortions } from './calculations/calculate-portions';
import { calculateItemNutrition, sumNutrition } from './calculations/calculate-totals';
import { buildMealPlanData, toItemSnapshot } from './mappers/meal-plan-builder';
import { toMealPlanDto } from './mappers/meal-plan-dto.mapper';
import { MealPlansRepository, type MealPlanRow, type MealRow } from './meal-plans.repository';
import type { MealPlanDto, NutritionTotals } from './meal-plans.schemas';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const SWAPPED_MEAL_MIN_SHARE = 0.5;
const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';

// LLM failures (503 / 502) are answered by AiExceptionFilter.
@Injectable()
export class AiMealPlansService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly ai: AiService,
  ) {}

  /**
   * Generates a week's plan and stores it as a draft. TODO: the weekly budget check and retry.
   * @throws ConflictException when the week already has a plan.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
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
   * Replaces every meal not eaten yet with meals different from the old ones. Eaten meals
   * stay, and their day and slot get no new meal.
   * @throws NotFoundException when the plan is not the user's.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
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
    const eatenMeals = plan.plannedMeals.filter(({ isConsumed }) => isConsumed);
    const mealsToCreate = planData.plannedMeals.filter(
      (newMeal) => !eatenMeals.some(({ dayIndex, slot }) => dayIndex === newMeal.dayIndex && slot === newMeal.slot),
    );
    const regeneratedPlan = await this.mealPlansRepository.replaceMeals(plan.id, {
      ...planData,
      plannedMeals: mealsToCreate,
    });
    return toMealPlanDto(regeneratedPlan);
  }

  /**
   * Replaces one meal with a new one for the same slot, sized to the calories the day still
   * needs. Targets come from the plan's snapshot; foods come from the user's current
   * settings, so a food they avoid now is never offered.
   * @throws NotFoundException when the meal is not in the user's plan.
   * @throws ConflictException when the meal is already eaten.
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   */
  async swapMeal({ userId, mealPlanId, mealId }: MealRef): Promise<MealPlanDto> {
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
    const restOfDayTotals = calculateRestOfDayTotals(plan, meal);
    const { meal: template } = await this.requestSwappedMeal({
      settings: plan,
      foods,
      slot: meal.slot,
      replacedMealName: meal.name,
      restOfDayTotals,
    });
    const [mealWithPortions] = calculatePortions([template], {
      foods,
      mealKcalTarget: calculateSwappedMealKcalTarget(plan, restOfDayTotals.kcal),
    });
    const swappedPlan = await this.mealPlansRepository.replaceMeal({
      mealPlanId: plan.id,
      mealId: meal.id,
      meal: { name: mealWithPortions.name, items: mealWithPortions.items.map(toItemSnapshot) },
    });
    // The user can tick "eaten" while the LLM is answering.
    if (!swappedPlan) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }
    return toMealPlanDto(swappedPlan);
  }

  // Shared by generate and regenerate; mealNamesToAvoid is regenerate's old meal names.
  private async buildWeekPlan({
    userId,
    weekStartDate,
    mealNamesToAvoid,
  }: {
    userId: string;
    weekStartDate: Date;
    mealNamesToAvoid?: string[];
  }): Promise<NewMealPlan> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const { meals: templates } = await this.requestMealTemplates({ settings, foods, mealNamesToAvoid });
    const mealsWithPortions = calculatePortions(templates, { foods, mealKcalTarget: calculateMealKcalTarget(settings) });
    return buildMealPlanData({ userId, weekStartDate, settings, mealsWithPortions });
  }

  private async findAllowedFoods(settings: PlannerSettingsWithAvoidedFoods): Promise<CatalogFood[]> {
    const foods = await this.foodsService.listAllowedForPlanning({
      dietType: settings.dietType,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    return foods;
  }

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

// What the day still needs, but never under half an even share, so a day whose other
// meals already reach the target still gets a real meal.
function calculateSwappedMealKcalTarget(settings: GenerationSettings, restOfDayKcal: number): number {
  const minimumKcal = calculateMealKcalTarget(settings) * SWAPPED_MEAL_MIN_SHARE;
  return Math.max(settings.targetKcal - restOfDayKcal, minimumKcal);
}

function calculateRestOfDayTotals(plan: MealPlanRow, swappedMeal: MealRow): NutritionTotals {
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
