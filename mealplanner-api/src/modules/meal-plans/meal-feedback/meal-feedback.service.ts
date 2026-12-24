import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { MealRef } from '../dto/meal-item.dto';
import { MealPlansRepository } from '../meal-plans.repository';
import type { RateMealDto } from '../meal-plans.schemas';
import { MealFeedbackRepository } from './meal-feedback.repository';

const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const UNNAMED_MEAL_MESSAGE = 'A meal without a name cannot be rated';

type RateMealInput = MealRef & RateMealDto;

@Injectable()
export class MealFeedbackService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly mealFeedbackRepository: MealFeedbackRepository,
  ) {}

  /**
   * Saves the user's rating of a dish, by its name, replacing any earlier one.
   * @throws NotFoundException when the meal is not in that plan or the plan belongs to someone else.
   * @throws UnprocessableEntityException when the meal has no name.
   */
  async rateMeal({ userId, mealPlanId, mealId, rating }: RateMealInput): Promise<void> {
    const meal = await this.mealPlansRepository.findMealNameForUser(mealId, mealPlanId, userId);
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    if (!meal.name) {
      throw new UnprocessableEntityException(UNNAMED_MEAL_MESSAGE);
    }
    await this.mealFeedbackRepository.upsert({ 
      userId, 
      mealName: meal.name, 
      rating }
    );
  }
}
