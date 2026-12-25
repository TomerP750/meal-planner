import {
  addDaysToIsoDate,
  canGenerateWeek,
  isoDateToUtcDate,
  mealTimesForDay,
  utcDateToIsoDate,
} from '@mealplanner/shared';
import { AiService } from '@nestjs/ai';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood, Prisma } from '../../../generated/prisma/client';
import { FoodsService } from '../../foods/foods.service';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';
import { PlannerSettingsService } from '../../planner-settings/planner-settings.service';
import type { MealRef, CreateMealData, CreateMealPlanData, ReplaceMealData } from '../meal-plans.types';
import { buildGeneratedMealsSchema, buildSwappedMealSchema, type GeneratedMeal } from './meal-plan-llm.schemas';
import {
  buildSwapUserPrompt,
  buildUserPrompt,
  DIFFERENT_MEALS_PER_MEAL_TIME,
  SYSTEM_PROMPT,
  type MealPlanPromptInput,
  type SwapPromptInput,
} from './meal-plan.prompts';
import { calculateMealKcalTarget } from '../utils/calculations/calculate-kcal-targets';
import { calculatePortions } from '../utils/calculations/calculate-portions';
import { calculateMealNutritionValues, calculateMealsCost } from '../utils/calculations/calculate-totals';
import { buildMealPlanData, toItemSnapshot } from '../utils/meal-plan-builder';
import { toMealPlanDto } from '../meal-plan-dto.mapper';
import { listMealNames } from '../meal-feedback/list-meal-names';
import { MealFeedbackService, type MealPreferences } from '../meal-feedback/meal-feedback.service';
import { MealPlansRepository, type MealPlanEntity, type PlannedMealEntity } from '../meal-plans.repository';
import type { MealPlanDto } from '../meal-plans.schemas';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const WEEK_NOT_OPEN_MESSAGE = 'You can only generate a plan for the current week or the next one';
const OVER_BUDGET_MESSAGE =
  'We could not find a plan within your weekly budget. Try a higher budget or fewer foods to avoid.';
const SWAP_OVER_BUDGET_MESSAGE =
  'We could not find a new meal within your weekly budget, so your plan was not changed.';
// Decided 2026-12-21: at most 3 LLM calls per request.
const MAX_BUDGET_RETRIES = 2;
const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';

// LLM failures (503 / 502) are answered by AiExceptionFilter.
@Injectable()
export class AiMealPlansService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly mealFeedbackService: MealFeedbackService,
    private readonly ai: AiService,
  ) {}

  /**
   * Generates a week's plan within the weekly budget and stores it as a draft.
   * @throws ConflictException when the week already has a plan.
   * @throws UnprocessableEntityException when the week is not the current or next one, stays over
   * budget, or the foods cannot make meals.
   */
  async generate(userId: string, weekStartDate: string): Promise<MealPlanDto> {
    assertWeekCanBeGenerated(weekStartDate);
    const weekStart = isoDateToUtcDate(weekStartDate);
    const existingPlan = await this.mealPlansRepository.findByWeekForUser(userId, weekStart);
    if (existingPlan) {
      throw new ConflictException(WEEK_ALREADY_PLANNED_MESSAGE);
    }

    const planData = await this.buildWeekPlan({ userId, weekStartDate: weekStart });
    const plan = await this.mealPlansRepository.create(planData);
    return this.toDtoWithRatings(plan);
  }

  /**
   * Replaces every meal not eaten yet with meals different from the old ones. Eaten meals
   * stay, and their day and mealtime get no new meal.
   * @throws NotFoundException when the plan is not the user's.
   * @throws UnprocessableEntityException when the week stays over budget or the foods cannot make meals.
   */
  async regenerate(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }

    const planData = await this.buildWeekPlan({
      userId,
      weekStartDate: plan.weekStartDate,
      mealNamesToAvoid: listMealNames(plan),
      eatenMeals: plan.plannedMeals.filter(({ isConsumed }) => isConsumed),
    });
    const regeneratedPlan = await this.mealPlansRepository.replaceMeals(plan.id, planData);
    return this.toDtoWithRatings(regeneratedPlan);
  }

  /**
   * Replaces one meal with a new one for the same mealtime, sized to the old meal's calories.
   * Foods come from the user's current settings, so a food they avoid now is never offered.
   * @throws NotFoundException when the meal is not in the user's plan.
   * @throws ConflictException when the meal is already eaten.
   * @throws UnprocessableEntityException when the week would stay over budget or the foods cannot make meals.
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

    const newMeal = await this.buildSwappedMeal(plan, meal);
    const swappedPlan = await this.mealPlansRepository.replaceMeal({
      mealPlanId: plan.id,
      mealId: meal.id,
      meal: newMeal,
    });
    // The user can tick "eaten" while the LLM is answering.
    if (!swappedPlan) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }
    return this.toDtoWithRatings(swappedPlan);
  }

  // Like buildWeekPlan, asks the LLM again while the week with the new meal is over budget.
  private async buildSwappedMeal(plan: MealPlanEntity, replacedMeal: PlannedMealEntity): Promise<ReplaceMealData> {
    const settings = await this.plannerSettingsService.findForPlanning(plan.userId);
    const foods = await this.findAllowedFoods(settings);
    const mealPreferences = await this.mealFeedbackService.getMealPreferences(plan.userId);
    const replacedMealNutrition = calculateMealNutritionValues(replacedMeal);
    const otherMeals = plan.plannedMeals.filter(({ id }) => id !== replacedMeal.id);
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 0; attempt <= MAX_BUDGET_RETRIES; attempt++) {
      const generatedMeal = await this.requestSwappedMeal({
        settings: plan,
        foods,
        mealPreferences: withoutLikedMeals(mealPreferences, listMealNames(plan)),
        favoriteFoodNames: listFavoriteFoodNames(foods, settings),
        mealTime: replacedMeal.mealTime,
        replacedMealName: replacedMeal.name,
        replacedMealNutrition,
        overBudgetWeeklyCost,
      });
      const [mealWithPortions] = calculatePortions([generatedMeal], {
        foods,
        mealKcalTarget: replacedMealNutrition.kcal,
      });
      const newMeal = { name: mealWithPortions.name, items: mealWithPortions.items.map(toItemSnapshot) };
      const weeklyCost = calculateMealsCost([...otherMeals, newMeal]);
      if (weeklyCost.lte(plan.weeklyBudget)) {
        return newMeal;
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(SWAP_OVER_BUDGET_MESSAGE);
  }

  /**
   * Shared by generate and regenerate. Asks the LLM again, told the last week's cost, while
   * the week is over budget, at most MAX_BUDGET_RETRIES times. Regenerate passes the old meal
   * names to avoid and the eaten meals, which stay and count toward the cost.
   * @throws UnprocessableEntityException when the week stays over budget or the foods cannot make meals.
   */
  private async buildWeekPlan({
    userId,
    weekStartDate,
    mealNamesToAvoid = [],
    eatenMeals = [],
  }: {
    userId: string;
    weekStartDate: Date;
    mealNamesToAvoid?: string[];
    eatenMeals?: PlannedMealEntity[];
  }): Promise<CreateMealPlanData> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const mealPreferences = await this.mealFeedbackService.getMealPreferences(userId);
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 0; attempt <= MAX_BUDGET_RETRIES; attempt++) {
      const generatedMeals = await this.requestGeneratedMeals({
        settings,
        foods,
        mealPreferences: withoutLikedMeals(mealPreferences, mealNamesToAvoid),
        favoriteFoodNames: listFavoriteFoodNames(foods, settings),
        mealNamesToAvoid,
        overBudgetWeeklyCost,
      });
      const mealsWithPortions = calculatePortions(generatedMeals, {
        foods,
        mealKcalTarget: calculateMealKcalTarget(settings),
      });
      const planData = buildMealPlanData({ userId, weekStartDate, settings, mealsWithPortions });
      const plannedMeals = withoutEatenMealTimes(planData.plannedMeals, eatenMeals);
      const weeklyCost = calculateMealsCost([...plannedMeals, ...eatenMeals]);
      if (weeklyCost.lte(settings.weeklyBudget)) {
        return { ...planData, plannedMeals };
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(OVER_BUDGET_MESSAGE);
  }

  private async toDtoWithRatings(plan: MealPlanEntity): Promise<MealPlanDto> {
    return toMealPlanDto(plan, await this.mealFeedbackService.getRatingsForPlan(plan));
  }

  private async findAllowedFoods(settings: PlannerSettingsEntity): Promise<CatalogFood[]> {
    const foods = await this.foodsService.listAllowedForPlanning({
      dietType: settings.dietType,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    return foods;
  }

  private async requestSwappedMeal(input: SwapPromptInput): Promise<GeneratedMeal> {
    const { object } = await this.ai.generateObject({
      schema: buildSwappedMealSchema(
        input.foods.map(({ id }) => id),
        input.mealTime,
      ),
      schemaName: 'swapped_meal',
      instructions: SYSTEM_PROMPT,
      prompt: buildSwapUserPrompt(input),
      label: 'swap-meal',
    });
    return object.meal;
  }

  private async requestGeneratedMeals(input: MealPlanPromptInput): Promise<GeneratedMeal[]> {
    const { settings, foods } = input;
    const { object } = await this.ai.generateObject({
      schema: buildGeneratedMealsSchema(
        foods.map(({ id }) => id),
        mealTimesForDay(settings.mealsPerDay, settings.includeSnack),
        DIFFERENT_MEALS_PER_MEAL_TIME[settings.varietyStyle],
      ),
      schemaName: 'meal_templates',
      instructions: SYSTEM_PROMPT,
      prompt: buildUserPrompt(input),
      label: 'generate-meal-plan',
    });
    return object.meals;
  }
}

// The user's local date can be a day before or after the server's UTC date, so both are accepted.
function assertWeekCanBeGenerated(weekStartDate: string): void {
  const todayInUtc = utcDateToIsoDate(new Date());
  const possibleUserDates = [addDaysToIsoDate(todayInUtc, -1), addDaysToIsoDate(todayInUtc, 1)];
  if (!possibleUserDates.some((userDate) => canGenerateWeek(weekStartDate, userDate))) {
    throw new UnprocessableEntityException(WEEK_NOT_OPEN_MESSAGE);
  }
}

// An eaten meal keeps its day and mealtime, so no new meal goes there.
function withoutEatenMealTimes(newMeals: CreateMealData[], eatenMeals: PlannedMealEntity[]): CreateMealData[] {
  return newMeals.filter(
    (newMeal) =>
      !eatenMeals.some(({ dayIndex, mealTime }) => dayIndex === newMeal.dayIndex && mealTime === newMeal.mealTime),
  );
}

// A like for a meal already in the plan would contradict asking for different meals.
function withoutLikedMeals(preferences: MealPreferences, mealNames: string[]): MealPreferences {
  return {
    ...preferences,
    likedMealNames: preferences.likedMealNames.filter((likedMealName) => !mealNames.includes(likedMealName)),
  };
}

// Only offered foods: a favorite can still contain an avoided allergen or not fit the diet.
function listFavoriteFoodNames(offeredFoods: CatalogFood[], settings: PlannerSettingsEntity): string[] {
  const favoriteIds = new Set(settings.favoriteCatalogFoods.map(({ id }) => id));
  return offeredFoods.filter(({ id }) => favoriteIds.has(id)).map(({ name }) => name);
}

// A plan needs at least one protein and one carbohydrate food (PRD FR-5).
function assertFoodsCanMakeMeals(foods: CatalogFood[]): void {
  const categories = new Set(foods.map(({ category }) => category));
  if (!categories.has('PROTEIN') || !categories.has('CARBOHYDRATE')) {
    throw new UnprocessableEntityException(NOT_ENOUGH_FOODS_MESSAGE);
  }
}
