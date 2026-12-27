import { UnprocessableEntityException } from '@nestjs/common';
import type { CatalogFood } from '../../../generated/prisma/client';
import type { PlannerSettingsEntity } from '../../planner-settings/planner-settings.repository';

const NOT_ENOUGH_FOODS_MESSAGE =
  'Your foods to avoid leave no protein or no carbohydrate food to plan with. Avoid fewer foods and try again.';

// Only offered foods: a favorite can still contain an avoided allergen or not fit the diet.
export function listFavoriteFoodNames(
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

// A plan needs at least one protein and one carbohydrate food (PRD FR-5).
export function assertFoodsCanMakeMeals(foods: CatalogFood[]): void {
  const categories = new Set(foods.map(({ category }) => category));
  if (!categories.has('PROTEIN') || !categories.has('CARBOHYDRATE')) {
    throw new UnprocessableEntityException(NOT_ENOUGH_FOODS_MESSAGE);
  }
}
