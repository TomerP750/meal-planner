import { Injectable, NotFoundException } from '@nestjs/common';
import type { MealRef } from '../meal-plans.types';
import { PlannedMealsRepository } from './planned-meals.repository';

const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';

@Injectable()
export class PlannedMealsService {
  constructor(
    private readonly plannedMealsRepository: PlannedMealsRepository,
  ) {}

  async toggleMealConsumed({
    userId,
    mealPlanId,
    mealId,
  }: MealRef): Promise<boolean> {
    const meal = await this.plannedMealsRepository.findMealIsConsumedForUser(
      mealId,
      mealPlanId,
      userId,
    );
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    return this.plannedMealsRepository.updateIsConsumed(
      mealId,
      !meal.isConsumed,
    );
  }
}
