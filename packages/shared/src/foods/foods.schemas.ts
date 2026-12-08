import { z } from 'zod';
import { moneySchema } from '../common/money.schemas';
import {
  DIET_TYPES,
  FOOD_CATEGORIES,
  MEAL_SLOTS,
  NUTRITION_BASES,
} from '../planner/enums';

// Onboarding step 5: My Foods. A food is either picked from the catalog
// (nutrition comes from FoodReference on the server) or custom (the user
// enters nutrition). Both carry the price the user pays.
//
// Checked on the server, not here, because catalog items carry no category:
// at least one PROTEIN and one CARBOHYDRATE food (PRD FR-5).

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
  foodReferenceId: z.uuid(),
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
      const ids = foods.flatMap((f) => (f.kind === 'catalog' ? [f.foodReferenceId] : []));
      return new Set(ids).size === ids.length;
    },
    { error: 'Each catalog food can be added only once' },
  );

export type CatalogFoodInput = z.infer<typeof catalogFoodSchema>;
export type CustomFoodInput = z.infer<typeof customFoodSchema>;
export type UserFoodInput = z.infer<typeof userFoodSchema>;
export type MyFoodsInput = z.infer<typeof myFoodsSchema>;
