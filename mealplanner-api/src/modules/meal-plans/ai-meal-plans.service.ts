import {
  addDaysToIsoDate,
  canGenerateWeek,
  isoDateToUtcDate,
  mealSlotCount,
  mealSlotsForDay,
  utcDateToIsoDate,
} from '@mealplanner/shared';
import { AiService } from '@nestjs/ai';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood, Prisma } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import type { PlannerSettingsWithFoods } from '../planner-settings/dto/planner-settings.dto';
import { PlannerSettingsService } from '../planner-settings/planner-settings.service';
import type { MealRef, NewMeal } from './dto/meal-item.dto';
import type { NewMealPlan } from './dto/meal-plan.dto';
import {
  buildMealTemplatesSchema,
  buildSwappedMealSchema,
  MEAL_TEMPLATES_PER_SLOT,
  type GeneratedMealTemplates,
  type GenerationSettings,
  type MealPlanPromptInput,
  type MealPreferences,
  type SwappedMeal,
  type SwapPromptInput,
} from './llm/meal-plan-llm.schemas';
import { buildSwapUserPrompt, buildUserPrompt, SYSTEM_PROMPT } from './llm/meal-plan.prompts';
import { calculatePortions } from './calculations/calculate-portions';
import { calculateItemNutrition, sumNutrition } from './calculations/calculate-totals';
import { calculateWeeklyCost, isWithinBudget } from './calculations/calculate-weekly-totals';
import { buildMealPlanData, toItemSnapshot } from './mappers/meal-plan-builder';
import { toMealPlanDto } from './mappers/meal-plan-dto.mapper';
import { listMealNames } from './meal-feedback/list-meal-names';
import { MealFeedbackService } from './meal-feedback/meal-feedback.service';
import { MealPlansRepository, type MealPlanRow, type MealRow } from './meal-plans.repository';
import type { MealPlanDto, NutritionTotals } from './meal-plans.schemas';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const WEEK_NOT_OPEN_MESSAGE = 'You can only generate a plan for the current week or the next one';
const OVER_BUDGET_MESSAGE =
  'We could not find a plan within your weekly budget. Try a higher budget or fewer foods to avoid.';
const SWAPPED_MEAL_MIN_SHARE = 0.5;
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
   * stay, and their day and slot get no new meal.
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
    const mealPreferences = await this.mealFeedbackService.getMealPreferences(userId);
    const restOfDayTotals = calculateRestOfDayTotals(plan, meal);
    const { meal: template } = await this.requestSwappedMeal({
      settings: plan,
      foods,
      mealPreferences: withoutLikedMeals(mealPreferences, listMealNames(plan)),
      favoriteFoodNames: listFavoriteFoodNames(foods, settings),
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
    return this.toDtoWithRatings(swappedPlan);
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
    eatenMeals?: MealRow[];
  }): Promise<NewMealPlan> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const mealPreferences = await this.mealFeedbackService.getMealPreferences(userId);
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 0; attempt <= MAX_BUDGET_RETRIES; attempt++) {
      const { meals: templates } = await this.requestMealTemplates({
        settings,
        foods,
        mealPreferences: withoutLikedMeals(mealPreferences, mealNamesToAvoid),
        favoriteFoodNames: listFavoriteFoodNames(foods, settings),
        mealNamesToAvoid,
        overBudgetWeeklyCost,
      });
      const mealsWithPortions = calculatePortions(templates, { foods, mealKcalTarget: calculateMealKcalTarget(settings) });
      const planData = buildMealPlanData({ userId, weekStartDate, settings, mealsWithPortions });
      const plannedMeals = withoutEatenSlots(planData.plannedMeals, eatenMeals);
      const weeklyCost = calculateWeeklyCost([...plannedMeals, ...eatenMeals]);
      if (isWithinBudget(weeklyCost, settings.weeklyBudget)) {
        return { ...planData, plannedMeals };
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(OVER_BUDGET_MESSAGE);
  }

  private async toDtoWithRatings(plan: MealPlanRow): Promise<MealPlanDto> {
    return toMealPlanDto(plan, await this.mealFeedbackService.getRatingsForPlan(plan));
  }

  private async findAllowedFoods(settings: PlannerSettingsWithFoods): Promise<CatalogFood[]> {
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

// The user's local date can be a day before or after the server's UTC date, so both are accepted.
function assertWeekCanBeGenerated(weekStartDate: string): void {
  const todayInUtc = utcDateToIsoDate(new Date());
  const possibleUserDates = [addDaysToIsoDate(todayInUtc, -1), addDaysToIsoDate(todayInUtc, 1)];
  if (!possibleUserDates.some((userDate) => canGenerateWeek(weekStartDate, userDate))) {
    throw new UnprocessableEntityException(WEEK_NOT_OPEN_MESSAGE);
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

// An eaten meal keeps its day and slot, so no new meal goes there.
function withoutEatenSlots(newMeals: NewMeal[], eatenMeals: MealRow[]): NewMeal[] {
  return newMeals.filter(
    (newMeal) => !eatenMeals.some(({ dayIndex, slot }) => dayIndex === newMeal.dayIndex && slot === newMeal.slot),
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
function listFavoriteFoodNames(offeredFoods: CatalogFood[], settings: PlannerSettingsWithFoods): string[] {
  const favoriteIds = new Set(settings.favoriteCatalogFoods.map(({ id }) => id));
  return offeredFoods.filter(({ id }) => favoriteIds.has(id)).map(({ name }) => name);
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
