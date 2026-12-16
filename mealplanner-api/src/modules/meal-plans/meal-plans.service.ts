import { Injectable, NotFoundException } from '@nestjs/common';
import type { MealPlanWithMeals } from './dto/meal-plans.dto';
import { MealPlansRepository } from './meal-plans.repository';
import type { MealPlanResponse, MealPlanSummaryResponse } from './meal-plans.schemas';
import { toMealPlanResponse, toMealPlanSummaryResponse } from './utils/meal-plan-response.mapper';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';

@Injectable()
export class MealPlansService {
  constructor(private readonly mealPlansRepository: MealPlansRepository) {}

  /** The user's saved plans (drafts excluded), newest week first. */
  async listSaved(userId: string): Promise<MealPlanSummaryResponse[]> {
    const plans = await this.mealPlansRepository.findSavedByUserId(userId);
    return plans.map(toMealPlanSummaryResponse);
  }

  /**
   * Reopens one of the user's plans, saved or draft, with calculated totals.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async getById(userId: string, mealPlanId: string): Promise<MealPlanResponse> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    return toMealPlanResponse(plan);
  }

  /**
   * Saves a draft plan (PRD FR-11). Saving a plan that is already saved keeps its
   * original saved time.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async save(userId: string, mealPlanId: string): Promise<MealPlanResponse> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    if (plan.savedAt) {
      return toMealPlanResponse(plan);
    }
    const savedPlan = await this.mealPlansRepository.markSaved(plan.id);
    return toMealPlanResponse(savedPlan);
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
