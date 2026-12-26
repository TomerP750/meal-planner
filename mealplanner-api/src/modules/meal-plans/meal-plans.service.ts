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

  async getByWeek(userId: string, weekStartDate: string): Promise<WeeklyMealPlanDto> {
    const plan = await this.mealPlansRepository.findByWeekForUser(userId, weekStartDate);
    return { mealPlan: plan ? await this.buildMealPlanDto(plan) : null };
  }

  // Saving again keeps the original saved time.
  async save(userId: string, mealPlanId: string): Promise<MealPlanDto> {
    const plan = await this.findOwnedPlanOrThrow(userId, mealPlanId);
    if (plan.savedAt) {
      return this.buildMealPlanDto(plan);
    }
    const savedPlan = await this.mealPlansRepository.markSaved(plan.id);
    return this.buildMealPlanDto(savedPlan);
  }

  async toggleMealConsumed({ userId, mealPlanId, mealId }: MealRef): Promise<boolean> {
    const meal = await this.mealPlansRepository.findMealIsConsumedForUser(mealId, mealPlanId, userId);
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    return this.mealPlansRepository.updateIsConsumed(mealId, !meal.isConsumed);
  }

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
