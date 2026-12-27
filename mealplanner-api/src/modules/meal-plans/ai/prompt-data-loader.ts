import { Injectable } from '@nestjs/common';
import type { CatalogFood } from '../../../generated/prisma/client';
import { FoodsService } from '../../foods/foods.service';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';
import { PlannerSettingsService } from '../../planner-settings/planner-settings.service';
import { MealFeedbackService } from '../meal-feedback/meal-feedback.service';
import { withoutLikedMeals } from '../meal-feedback/without-liked-meals';
import { assertFoodsCanMakeMeals, listFavoriteFoodNames } from '../utils/offered-foods';
import type { MealPlanPromptData } from './meal-plan.prompts';

@Injectable()
export class PromptDataLoader {
  constructor(
    private readonly plannerSettingsService: PlannerSettingsService,
    private readonly foodsService: FoodsService,
    private readonly mealFeedbackService: MealFeedbackService,
  ) {}

  async loadPromptData(userId: string, mealNamesToAvoid: string[]): Promise<MealPlanPromptData> {
    const settings = await this.plannerSettingsService.findForPlanning(userId);
    const foods = await this.findAllowedFoods(settings);
    const likedAndDislikedMeals = await this.mealFeedbackService.getLikedAndDislikedMeals(userId);
    return {
      settings,
      foods,
      likedAndDislikedMeals: withoutLikedMeals(likedAndDislikedMeals, mealNamesToAvoid),
      favoriteFoodNames: listFavoriteFoodNames(foods, settings),
      mealNamesToAvoid,
    };
  }

  private async findAllowedFoods(settings: PlannerSettingsEntity): Promise<CatalogFood[]> {
    const foods = await this.foodsService.listAllowedForPlanning({
      dietType: settings.dietType,
      avoidedAllergens: settings.avoidedAllergens,
      avoidedCatalogFoodIds: settings.avoidedCatalogFoods.map(({ id }) => id),
    });
    assertFoodsCanMakeMeals(foods);
    return foods;
  }
}
