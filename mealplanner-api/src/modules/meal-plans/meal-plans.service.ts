import { Injectable, NotFoundException } from '@nestjs/common';
import type { MealRef } from './meal-plans.types';
import { MealFeedbackService } from './meal-feedback/meal-feedback.service';
import { MealPlansRepository, type MealPlanEntity } from './meal-plans.repository';
import type { MealPlanDto, WeeklyMealPlanDto } from './meal-plans.schemas';
import { toMealPlanDto } from './mappers/meal-plan-dto.mapper';

const MEAL_PLAN_NOT_FOUND_MESSAGE = 'Meal plan not found';
const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';

@Injectable()
export class MealPlansService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly mealFeedbackService: MealFeedbackService,
  ) {}

  async getById(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    return this.buildMealPlanDto(plan);
  }

  /**
   * The user's plan for one week, saved or draft, with calculated totals. A week with
   * no plan is an expected state (the dashboard's empty week), so it returns
   * `{ mealPlan: null }` instead of throwing.
   * @param weekStartDate the week's Sunday as an ISO date (YYYY-MM-DD), already validated.
   */
  async getByWeek(userId: string, weekStartDate: string): Promise<WeeklyMealPlanDto> {
    const plan = await this.mealPlansRepository.findByWeekForUser(userId, weekStartDate);
    return { mealPlan: plan ? await this.buildMealPlanDto(plan) : null };
  }

  /**
   * Saves a draft plan (PRD FR-11). Saving a plan that is already saved keeps its
   * original saved time.
   * @throws NotFoundException when the plan does not exist or belongs to someone else.
   */
  async save(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    if (plan.savedAt) {
      return this.buildMealPlanDto(plan);
    }
    const savedPlan = await this.mealPlansRepository.markSaved(plan.id);
    return this.buildMealPlanDto(savedPlan);
  }

  /**
   * Flips a meal's "eaten" checkbox. Works on drafts and saved plans.
   * @returns the checkbox after the flip.
   * @throws NotFoundException when the meal is not in that plan or the plan belongs to someone else.
   */
  async toggleMealConsumed({ userId, mealPlanId, mealId }: MealRef): Promise<boolean> {
    const meal = await this.mealPlansRepository.findMealIsConsumedForUser(mealId, mealPlanId, userId);
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    return this.mealPlansRepository.updateIsConsumed(mealId, !meal.isConsumed);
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

  async buildMealPlanDto(plan: MealPlanEntity): Promise<MealPlanDto> {
    const ratings = await this.mealFeedbackService.getRatingsForPlan(plan);
    return toMealPlanDto(plan, ratings);
  }

  // Another user's plan answers 404, not 403, so ids of other users' plans are not revealed.
  private async findOwnedPlanOrThrow(userId: string, mealPlanId: string): Promise<MealPlanEntity> {
    const plan = await this.mealPlansRepository.findByIdForUser(mealPlanId, userId);
    if (!plan) {
      throw new NotFoundException(MEAL_PLAN_NOT_FOUND_MESSAGE);
    }
    return plan;
  }
}
