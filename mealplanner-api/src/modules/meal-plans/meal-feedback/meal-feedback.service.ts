import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { MealRating } from '../../../generated/prisma/client';
import type { MealRef } from '../meal-plans.types';
import type { MealPlanEntity } from '../meal-plans.repository';
import type { RateMealDto } from '../meal-plans.schemas';
import { PlannedMealsRepository } from '../planned-meals/planned-meals.repository';
import { listMealNames } from './list-meal-names';
import { MealFeedbackRepository } from './meal-feedback.repository';

const PLANNED_MEAL_NOT_FOUND_MESSAGE = 'Meal not found';
const UNNAMED_MEAL_MESSAGE = 'A meal without a name cannot be rated';
const MAX_MEALS_PER_RATING_IN_PROMPT = 30;

export type RatingsByMealName = Map<string, MealRating>;
export type LikedAndDislikedMeals = {
  likedMealNames: string[];
  dislikedMealNames: string[];
};

type RateMealInput = MealRef & RateMealDto;

@Injectable()
export class MealFeedbackService {
  constructor(
    private readonly plannedMealsRepository: PlannedMealsRepository,
    private readonly mealFeedbackRepository: MealFeedbackRepository,
  ) {}

  /** The owner's ratings of the plan's meals. Meals they have not rated are missing from the map. */
  async getRatingsForPlan(plan: MealPlanEntity): Promise<RatingsByMealName> {
    const feedback = await this.mealFeedbackRepository.findByMealNames(
      plan.userId,
      listMealNames(plan),
    );
    return new Map(feedback.map(({ mealName, rating }) => [mealName, rating]));
  }

  /** The user's most recent likes and dislikes, for the LLM prompts. */
  async getLikedAndDislikedMeals(
    userId: string,
  ): Promise<LikedAndDislikedMeals> {
    const [likedMealNames, dislikedMealNames] = await Promise.all([
      this.mealFeedbackRepository.findRecentMealNames(
        userId,
        'LIKE',
        MAX_MEALS_PER_RATING_IN_PROMPT,
      ),
      this.mealFeedbackRepository.findRecentMealNames(
        userId,
        'DISLIKE',
        MAX_MEALS_PER_RATING_IN_PROMPT,
      ),
    ]);
    return { likedMealNames, dislikedMealNames };
  }

  async rateMeal({
    userId,
    mealPlanId,
    mealId,
    rating,
  }: RateMealInput): Promise<void> {
    const meal = await this.plannedMealsRepository.findMealNameForUser(
      mealId,
      mealPlanId,
      userId,
    );
    if (!meal) {
      throw new NotFoundException(PLANNED_MEAL_NOT_FOUND_MESSAGE);
    }
    if (!meal.name) {
      throw new UnprocessableEntityException(UNNAMED_MEAL_MESSAGE);
    }
    await this.mealFeedbackRepository.upsert({
      userId,
      mealName: meal.name,
      rating,
    });
  }
}
