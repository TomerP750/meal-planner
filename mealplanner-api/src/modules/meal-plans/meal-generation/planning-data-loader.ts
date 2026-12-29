import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood, DietType } from '../../../generated/prisma/client';
import { FoodsService } from '../../foods/foods.service';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';
import { PlannerSettingsService } from '../../planner-settings/planner-settings.service';
import {
  MealFeedbackService,
  type LikedAndDislikedMeals,
} from '../meal-feedback/meal-feedback.service';
import type { MealPlanPromptData } from './llm/meal-plan.prompts';

const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';

@Injectable()
export class PlanningDataLoader {
  constructor(
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly mealFeedbackService: MealFeedbackService,
  ) {}

  /** Only a swap passes the plan's diet: its new meal must fit that diet and the user's current one. */
  async loadPlanningData(
    userId: string,
    mealNamesToAvoid: string[],
    planDietType?: DietType,
  ): Promise<MealPlanPromptData> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const dietTypes = planDietType
      ? [settings.dietType, planDietType]
      : [settings.dietType];
    const foods = await this.foodsService.listAllowedForPlanning({
      dietTypes,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    const likedAndDislikedMeals =
      await this.mealFeedbackService.getLikedAndDislikedMeals(userId);
    return {
      settings,
      foods,
      likedAndDislikedMeals: withoutLikedMeals(
        likedAndDislikedMeals,
        mealNamesToAvoid,
      ),
      favoriteFoodNames: listFavoriteFoodNames(foods, settings),
      mealNamesToAvoid,
    };
  }
}

// A plan needs at least one protein and one carbohydrate food (PRD FR-5).
function assertFoodsCanMakeMeals(foods: CatalogFood[]): void {
  const categories = new Set(foods.map(({ category }) => category));
  if (!categories.has('PROTEIN') || !categories.has('CARBOHYDRATE')) {
    throw new UnprocessableEntityException(NOT_ENOUGH_FOODS_MESSAGE);
  }
}

// A like for a meal already in the plan would contradict asking for different meals.
function withoutLikedMeals(
  { likedMealNames, dislikedMealNames }: LikedAndDislikedMeals,
  mealNames: string[],
): LikedAndDislikedMeals {
  return {
    likedMealNames: likedMealNames.filter(
      (likedMealName) => !mealNames.includes(likedMealName),
    ),
    dislikedMealNames,
  };
}

// Only offered foods: a favorite can still contain an avoided allergen or not fit the diet.
function listFavoriteFoodNames(
  offeredFoods: CatalogFood[],
  settings: PlannerSettingsEntity,
): string[] {
  const favoriteIds = new Set(
    settings.favoriteCatalogFoods.map(({ id }) => id),
  );
  return offeredFoods
    .filter(({ id }) => favoriteIds.has(id))
    .map(({ name }) => name);
}
