import { Injectable } from '@nestjs/common';
import type { CatalogFood, DietType } from '../../../generated/prisma/client';
import { FoodsService } from '../../foods/foods.service';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';
import { PlannerSettingsService } from '../../planner-settings/planner-settings.service';
import { MealFeedbackService } from '../meal-feedback/meal-feedback.service';
import { withoutLikedMeals } from '../meal-feedback/without-liked-meals';
import {
  assertFoodsCanMakeMeals,
  listFavoriteFoodNames,
} from '../utils/offered-foods';
import type { MealPlanPromptData } from './meal-plan.prompts';

@Injectable()
export class PromptDataLoader {
  constructor(
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly mealFeedbackService: MealFeedbackService,
  ) {}

  /** Only a swap passes the plan's diet: its new meal must fit that diet and the user's current one. */
  async loadPromptData(
    userId: string,
    mealNamesToAvoid: string[],
    planDietType?: DietType,
  ): Promise<MealPlanPromptData> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const dietTypes = planDietType
      ? [settings.dietType, planDietType]
      : [settings.dietType];
    const foods = await this.findAllowedFoods(settings, dietTypes);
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

  private async findAllowedFoods(
    settings: PlannerSettingsEntity,
    dietTypes: DietType[],
  ): Promise<CatalogFood[]> {
    const foods = await this.foodsService.listAllowedForPlanning({
      dietTypes,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    return foods;
  }
}
