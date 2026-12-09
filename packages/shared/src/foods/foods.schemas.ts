import { z } from 'zod';
import { moneySchema } from '../common/money.schemas';
import {
  ALLERGENS,
  DIET_TYPES,
  FOOD_CATEGORIES,
  MEAL_SLOTS,
  NUTRITION_BASES,
  type Allergen,
  type DietType,
  type FoodCategory,
} from '../planner/enums';

// My Foods (PRD FR-5): every catalog food that fits the user's diet and is not
// avoided, plus custom foods. A UserFood is either the user's own price for a
// catalog food or a custom food with its nutrition. Managed after onboarding.

export const NUTRITION_VALUE_MAX = 2000;
export const PRICE_QUANTITY_MAX = 100000;
export const MY_FOODS_MAX = 100;

// What the user pays: `price` for `priceQuantity` grams (PER_100G foods) or
// units (PER_UNIT foods), e.g. "9.00" for 1000 g.
const priceFields = {
  price: moneySchema,
  priceQuantity: z
    .number({ error: 'Enter the quantity this price is for' })
    .positive({ error: 'Quantity must be more than 0' })
    .max(PRICE_QUANTITY_MAX),
};

const nutritionValue = z.number().nonnegative().max(NUTRITION_VALUE_MAX);

export const catalogFoodSchema = z.strictObject({
  kind: z.literal('catalog'),
  catalogFoodId: z.uuid(),
  ...priceFields,
});

export const customFoodSchema = z.strictObject({
  kind: z.literal('custom'),
  name: z.string().trim().min(1, { error: 'Enter a name' }).max(100),
  category: z.enum(FOOD_CATEGORIES, { error: 'Choose a category' }),
  basis: z.enum(NUTRITION_BASES, { error: 'Choose per 100 g or per unit' }),
  // Per 100 g or per unit, matching `basis`.
  kcal: nutritionValue,
  proteinG: nutritionValue,
  carbsG: nutritionValue,
  fatG: nutritionValue,
  slots: z.array(z.enum(MEAL_SLOTS)).min(1, { error: 'Choose at least one meal' }),
  dietTypes: z.array(z.enum(DIET_TYPES)),
  ...priceFields,
});

export const userFoodSchema = z.discriminatedUnion('kind', [
  catalogFoodSchema,
  customFoodSchema,
]);

export const myFoodsSchema = z
  .array(userFoodSchema)
  .min(1, { error: 'Add at least one food' })
  .max(MY_FOODS_MAX)
  .refine(
    (foods) => {
      const ids = foods.flatMap((f) => (f.kind === 'catalog' ? [f.catalogFoodId] : []));
      return new Set(ids).size === ids.length;
    },
    { error: 'Each catalog food can be added only once' },
  );

export type CatalogFoodInput = z.infer<typeof catalogFoodSchema>;
export type CustomFoodInput = z.infer<typeof customFoodSchema>;
export type UserFoodInput = z.infer<typeof userFoodSchema>;
export type MyFoodsInput = z.infer<typeof myFoodsSchema>;

// Onboarding step 5: foods to avoid. Nothing is avoided by default.
export const foodsToAvoidSchema = z.strictObject({
  allergens: z
    .array(z.enum(ALLERGENS))
    .refine((list) => new Set(list).size === list.length, {
      error: 'Each allergen can be chosen only once',
    }),
  catalogFoodIds: z
    .array(z.uuid())
    .max(MY_FOODS_MAX)
    .refine((ids) => new Set(ids).size === ids.length, {
      error: 'Each food can be avoided only once',
    }),
});

export type FoodsToAvoidInput = z.infer<typeof foodsToAvoidSchema>;

/** A catalog food as GET /api/planner/foods/catalog returns it. */
export type CatalogFoodResponse = {
  id: string;
  name: string;
  category: FoodCategory;
  dietTypes: DietType[];
  allergens: Allergen[];
};
