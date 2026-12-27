import type { CatalogFood } from '../../generated/prisma/client';
import type { CatalogFoodDto } from './foods.schemas';

export function toCatalogFoodDto({
  id,
  name,
  category,
  dietTypes,
  allergens,
}: CatalogFood): CatalogFoodDto {
  return { id, name, category, dietTypes, allergens };
}
