import { isoDateToUtcDate } from '@mealplanner/shared';
import { ConflictException, Injectable, NotFoundException, NotImplementedException } from '@nestjs/common';
import type { PlannedMealRef } from './dto/meal-plans.dto';
import { MealPlansRepository } from './meal-plans.repository';
import type { MealPlanDto } from './meal-plans.schemas';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';
const WEEK_ALREADY_PLANNED_MESSAGE = 'This week already has a meal plan; regenerate it instead';
const LLM_GENERATION_NOT_BUILT_MESSAGE = 'Meal plan generation by LLM is not built yet';

/**
 * The meal plan operations that ask the LLM for meals: generate a week, regenerate it,
 * swap one meal. Every route that uses it is rate limited with @LlmRateLimit().
 */
@Injectable()
export class AiMealPlansService {
  constructor(private readonly mealPlansRepository: MealPlansRepository) {}

  /**
   * Generates the user's plan for one week with the LLM, from their current planner
   * settings, and stores it as a draft.
   *
   * Skeleton: only the "one plan per week" check is in place. Still to build: load the
   * settings and allowed foods, ask the LLM for meal templates, fit portions, lay out the
   * week, check the budget (retrying with feedback), and save the plan with its snapshots.
   * @param weekStartDate the week's Sunday as an ISO date (YYYY-MM-DD), already validated.
   * @throws ConflictException when the week already has a plan (regenerate it instead).
   */
  async generate(userId: string, weekStartDate: string): Promise<MealPlanDto> {
    const existingPlan = await this.mealPlansRepository.findByWeekForUser(userId, isoDateToUtcDate(weekStartDate));
    if (existingPlan) {
      throw new ConflictException(WEEK_ALREADY_PLANNED_MESSAGE);
    }
    throw new NotImplementedException(LLM_GENERATION_NOT_BUILT_MESSAGE);
  }

  /**
   * Replaces a plan's meals with newly generated ones, from the user's current planner
   * settings. The plan becomes a draft again. Works on drafts and saved plans.
   *
   * Skeleton: only the ownership check is in place. Still to build with generation.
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
   * Skeleton: only the ownership and eaten checks are in place. Still to build, with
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
}
