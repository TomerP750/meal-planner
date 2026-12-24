import { z } from 'zod';
import { ALLERGENS, DIET_TYPES, type Allergen, type DietType, type FoodCategory } from '../planner/enums';

// Foods come from the seeded catalog only, at their estimated prices. Users'
// own prices and custom foods (PRD FR-5 "My Foods") are postponed.

export const AVOIDED_FOODS_MAX = 100;

// A planner settings section: foods to avoid. Nothing is avoided by default.
export const foodsToAvoidSchema = z.strictObject({
  allergens: z
    .array(z.enum(ALLERGENS))
    .refine((list) => new Set(list).size === list.length, {
      error: 'Each allergen can be chosen only once',
    }),
  catalogFoodIds: z
    .array(z.uuid())
    .max(AVOIDED_FOODS_MAX)
    .refine((ids) => new Set(ids).size === ids.length, {
      error: 'Each food can be avoided only once',
    }),
});

export type FoodsToAvoidDto = z.infer<typeof foodsToAvoidSchema>;

export const FAVORITE_FOODS_MAX = 100;

// Catalog foods the planner prefers when it writes meals.
export const favoriteFoodIdsSchema = z
  .array(z.uuid())
  .max(FAVORITE_FOODS_MAX)
  .refine((ids) => new Set(ids).size === ids.length, {
    error: 'Each food can be a favorite only once',
  });

// GET /api/planner/foods/catalog?dietType=VEGAN. Sign-up sends the diet chosen in
// the eating style section, before it is saved; without it, every catalog food is listed.
export const catalogFoodsQuerySchema = z.strictObject({
  dietType: z.enum(DIET_TYPES).optional(),
});

export type CatalogFoodsQueryDto = z.infer<typeof catalogFoodsQuerySchema>;

/** A catalog food as GET /api/planner/foods/catalog returns it. */
export type CatalogFoodDto = {
  id: string;
  name: string;
  category: FoodCategory;
  dietTypes: DietType[];
  allergens: Allergen[];
};
