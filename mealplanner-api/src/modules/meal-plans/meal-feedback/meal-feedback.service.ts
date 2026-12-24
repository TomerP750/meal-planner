import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { MealRef } from '../dto/meal-item.dto';
import type { MealPreferences } from '../llm/meal-plan-llm.schemas';
import type { RatingsByMealName } from '../mappers/meal-plan-dto.mapper';
import { MealPlansRepository, type MealPlanRow } from '../meal-plans.repository';
import type { RateMealDto } from '../meal-plans.schemas';
import { listMealNames } from './list-meal-names';
import { MealFeedbackRepository } from './meal-feedback.repository';

const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const UNNAMED_MEAL_MESSAGE = 'A meal without a name cannot be rated';
const MAX_MEALS_PER_RATING_IN_PROMPT = 30;

type RateMealInput = MealRef & RateMealDto;

@Injectable()
export class MealFeedbackService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
    private readonly mealFeedbackRepository: MealFeedbackRepository,
  ) {}

  /** The owner's ratings of the plan's meals. Meals they have not rated are missing from the map. */
  async getRatingsForPlan(plan: MealPlanRow): Promise<RatingsByMealName> {
    const feedback = await this.mealFeedbackRepository.findByMealNames(plan.userId, listMealNames(plan));
    return new Map(feedback.map(({ mealName, rating }) => [mealName, rating]));
  }

  /** The user's most recent likes and dislikes, for the LLM prompts. */
  async getMealPreferences(userId: string): Promise<MealPreferences> {
    const [likedMealNames, dislikedMealNames] = await Promise.all([
      this.mealFeedbackRepository.findRecentMealNames(userId, 'LIKE', MAX_MEALS_PER_RATING_IN_PROMPT),
      this.mealFeedbackRepository.findRecentMealNames(userId, 'DISLIKE', MAX_MEALS_PER_RATING_IN_PROMPT),
    ]);
    return { likedMealNames, dislikedMealNames };
  }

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
