import { isoDateToUtcDate } from '@mealplanner/shared';
import { AiOutputError, AiService } from '@nestjs/ai';
import {
  BadGatewayException,
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  NotImplementedException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { CatalogFood } from '../../generated/prisma/client';
import { FoodsService } from '../foods/foods.service';
import { PlannerSettingsService } from '../planner-settings/planner-settings.service';
import type { PlannedMealRef } from './dto/meal-plans.dto';
import {
  generatedMealTemplatesSchema,
  type GeneratedMealTemplates,
  type MealPlanPromptInput,
} from './generation/meal-plan-llm.schemas';
import { buildUserPrompt, SYSTEM_PROMPT } from './generation/meal-plan.prompts';
import { MealPlansRepository } from './meal-plans.repository';
import type { MealPlanDto } from './meal-plans.schemas';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const LLM_GENERATION_NOT_BUILT_MESSAGE = 'Meal plan generation by LLM is not built yet';
const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';
const LLM_UNAVAILABLE_MESSAGE = 'The meal plan generator is unavailable right now. Try again in a few minutes.';
const LLM_INVALID_ANSWER_MESSAGE = 'The meal plan generator returned an invalid plan. Try again.';

/**
 * The meal plan operations that ask the LLM for meals: generate a week, regenerate it,
 * swap one meal. Every route that uses it is rate limited with @LlmRateLimit().
 */
@Injectable()
export class AiMealPlansService {
  private readonly logger = new Logger(AiMealPlansService.name);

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
   * Built so far: the week check, the settings and allowed foods, and the LLM call. Still
   * to build: validate the meals, fit portions, lay out the week, check the budget
   * (retrying with feedback), and save the plan with its snapshots.
   * @param weekStartDate the week's Sunday as an ISO date (YYYY-MM-DD), already validated.
   * @throws ConflictException when the week already has a plan (regenerate it instead).
   * @throws UnprocessableEntityException when the allowed foods cannot make meals.
   * @throws ServiceUnavailableException / BadGatewayException when the LLM call fails.
   */
  async generate(userId: string, weekStartDate: string): Promise<MealPlanDto> {
    const existingPlan = await this.mealPlansRepository.findByWeekForUser(userId, isoDateToUtcDate(weekStartDate));
    if (existingPlan) {
      throw new ConflictException(WEEK_ALREADY_PLANNED_MESSAGE);
    }

    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.foodsService.listAllowedForPlanning({
      dietType: settings.dietType,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);

    await this.requestMealTemplates({ settings, foods });
    throw new NotImplementedException(LLM_GENERATION_NOT_BUILT_MESSAGE);
  }

  /**
   * Replaces a plan's meals with newly generated ones, from the user's current planner
   * settings. The plan becomes a draft again. Works on drafts and saved plans.
   *
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async regenerate(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }
    throw new NotImplementedException(LLM_GENERATION_NOT_BUILT_MESSAGE);
  }

  /**
   * Replaces one meal with a new one the LLM writes for the same slot (decided
   * 2026-12-16: no list of alternatives, and the day's other meals stay as they are).
   * Works on drafts and saved plans.
   *
   * LLM generation: ask for one meal for this slot, given the day's other meals and
   * what the day still needs; validate it like a generated plan (offered foods only,
   * portion steps); replace the meal and its items with catalog snapshots.
   * @throws NotFoundException when the meal is not in that plan or the plan belongs to someone else.
   * @throws ConflictException when the meal is already marked as eaten.
   */
  async swapMeal({ userId, mealPlanId, mealId }: PlannedMealRef): Promise<MealPlanDto> {
    const meal = await this.mealPlansRepository.findMealIsConsumedForUser(mealId, mealPlanId, userId);
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    if (meal.isConsumed) {
      throw new ConflictException(CONSUMED_MEAL_SWAP_MESSAGE);
    }
    throw new NotImplementedException(LLM_GENERATION_NOT_BUILT_MESSAGE);
  }

  /**
   * Asks the LLM for the week's meal templates. Provider failures become the API's own
   * errors; the raw error is never returned or logged, since it may hold request details.
   */
  private async requestMealTemplates(input: MealPlanPromptInput): Promise<GeneratedMealTemplates> {
    try {
      const { object } = await this.ai.generateObject({
        schema: generatedMealTemplatesSchema,
        schemaName: 'meal_templates',
        instructions: SYSTEM_PROMPT,
        prompt: buildUserPrompt(input),
        label: 'generate-meal-plan',
      });
      return object;
    } catch (error) {
      throw toLlmHttpException(error, this.logger);
    }
  }
}

// A plan needs at least one protein and one carbohydrate food (PRD FR-5).
function assertFoodsCanMakeMeals(foods: CatalogFood[]): void {
  const categories = new Set(foods.map(({ category }) => category));
  if (!categories.has('PROTEIN') || !categories.has('CARBOHYDRATE')) {
    throw new UnprocessableEntityException(NOT_ENOUGH_FOODS_MESSAGE);
  }
}

function toLlmHttpException(error: unknown, logger: Logger): HttpException {
  logger.warn(`Meal plan LLM call failed: ${error instanceof Error ? error.name : 'unknown error'}`);
  if (error instanceof AiOutputError) {
    return new BadGatewayException(LLM_INVALID_ANSWER_MESSAGE);
  }
  return new ServiceUnavailableException(LLM_UNAVAILABLE_MESSAGE);
}
