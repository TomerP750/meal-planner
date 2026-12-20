import { isoDateToUtcDate } from '@mealplanner/shared';
import { ConflictException, Injectable, NotFoundException, NotImplementedException } from '@nestjs/common';
import type { MealPlanWithMeals } from './dto/meal-plans.dto';
import { MealPlansRepository } from './meal-plans.repository';
import type { MealPlanDto, MealPlanSummaryDto, WeeklyMealPlanDto } from './meal-plans.schemas';
import { toMealPlanDto, toMealPlanSummaryDto } from './utils/meal-plan-dto.mapper';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const CONSUMED_MEAL_SWAP_MESSAGE = 'A meal marked as eaten cannot be swapped';

type PlannedMealRef = { userId: string; mealPlanId: string; mealId: string };

@Injectable()
export class MealPlansService {
  constructor(private readonly mealPlansRepository: MealPlansRepository) {}

  /** The user's saved plans (drafts excluded), newest week first. */
  async listSaved(userId: string): Promise<MealPlanSummaryDto[]> {
    const plans = await this.mealPlansRepository.findSavedByUserId(userId);
    return plans.map(toMealPlanSummaryDto);
  }

  /**
   * Reopens one of the user's plans, saved or draft, with calculated totals.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async getById(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    return toMealPlanDto(plan);
  }

  /**
   * The user's plan for one week, saved or draft, with calculated totals. A week with
   * no plan is an expected state (the dashboard's empty week), so it returns
   * `{ mealPlan: null }` instead of throwing.
   * @param weekStartDate the week's Sunday as an ISO date (YYYY-MM-DD), already validated.
   */
  async getByWeek(userId: string, weekStartDate: string): Promise<WeeklyMealPlanDto> {
    const plan = await this.mealPlansRepository.findByWeekForUser(userId, isoDateToUtcDate(weekStartDate));
    return { mealPlan: plan ? toMealPlanDto(plan) : null };
  }

  /**
   * Saves a draft plan (PRD FR-11). Saving a plan that is already saved keeps its
   * original saved time.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async save(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    if (plan.savedAt) {
      return toMealPlanDto(plan);
    }
    const savedPlan = await this.mealPlansRepository.markSaved(plan.id);
    return toMealPlanDto(savedPlan);
  }

  /**
   * Flips a meal's "eaten" checkbox. Works on drafts and saved plans.
   * @returns the checkbox after the flip.
   * @throws NotFoundException when the meal is not in that plan or the plan belongs to someone else.
   */
  async toggleMealConsumed({ userId, mealPlanId, mealId }: PlannedMealRef): Promise<boolean> {
    const meal = await this.mealPlansRepository.findMealIsConsumedForUser(mealId, mealPlanId, userId);
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    return this.mealPlansRepository.updateIsConsumed(mealId, !meal.isConsumed);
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
    throw new NotImplementedException('Meal swap needs LLM generation, which is not built yet');
  }

  /**
   * Deletes a plan with its meals and items, saved or draft.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async delete(userId: string, mealPlanId: string): Promise<void> {
    const deletedCount = await this.mealPlansRepository.deleteByIdForUser(mealPlanId, userId);
    if (deletedCount === 0) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }
  }

  // Another user's plan answers 404, not 403, so ids of other users' plans are not revealed.
  private async findOwnedPlanOrThrow(userId: string, mealPlanId: string): Promise<MealPlanWithMeals> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }
    return plan;
  }
}
