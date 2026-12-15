-- Brings the database up to the current schema. Besides merging the weekly budget into
-- planner settings, it applies earlier schema changes that never got a migration
-- (meal slots, allergens, catalog food prices, meal emphases).
--
-- Edited by hand from Prisma's output so existing rows survive:
--   - foods tagged MAIN_MEAL become LUNCH + DINNER instead of failing the enum change;
--   - each user's budget is copied from "budgets" before that table is dropped;
--   - new required catalog price columns get a placeholder for existing rows
--     (rerun the seed right after: it sets the real prices);
--   - new list columns start empty ('{}') for existing rows instead of NULL
--     (still nullable, as Prisma creates list columns).

-- CreateEnum
CREATE TYPE "Allergen" AS ENUM ('GLUTEN', 'MILK', 'EGGS', 'PEANUTS', 'TREE_NUTS', 'FISH', 'SHELLFISH', 'SOY', 'SESAME');

-- AlterEnum: MealSlot goes from (BREAKFAST, MAIN_MEAL, SNACK) to the seven PRD slots.
-- A MAIN_MEAL food suited the day's main meals, so it maps to LUNCH and DINNER.
BEGIN;
CREATE TYPE "MealSlot_new" AS ENUM ('BREAKFAST', 'MID_MORNING', 'LUNCH', 'AFTERNOON', 'DINNER', 'EVENING', 'SNACK');
ALTER TABLE "catalog_foods" ALTER COLUMN "slots" TYPE "MealSlot_new"[] USING (
  (
    array_remove("slots"::text[], 'MAIN_MEAL')
    || CASE WHEN 'MAIN_MEAL' = ANY ("slots"::text[]) THEN ARRAY['LUNCH', 'DINNER'] ELSE ARRAY[]::text[] END
  )::"MealSlot_new"[]
);
ALTER TABLE "user_foods" ALTER COLUMN "slots" TYPE "MealSlot_new"[] USING (
  (
    array_remove("slots"::text[], 'MAIN_MEAL')
    || CASE WHEN 'MAIN_MEAL' = ANY ("slots"::text[]) THEN ARRAY['LUNCH', 'DINNER'] ELSE ARRAY[]::text[] END
  )::"MealSlot_new"[]
);
ALTER TYPE "MealSlot" RENAME TO "MealSlot_old";
ALTER TYPE "MealSlot_new" RENAME TO "MealSlot";
DROP TYPE "public"."MealSlot_old";
COMMIT;

-- DropIndex: the (user_id, catalog_food_id) unique index already serves user_id lookups.
DROP INDEX "user_foods_user_id_idx";

-- AlterTable: catalog food allergens and estimated prices.
ALTER TABLE "catalog_foods" ADD COLUMN "allergens" "Allergen"[] DEFAULT '{}',
ADD COLUMN "estimated_price" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "estimated_price_quantity" DOUBLE PRECISION NOT NULL DEFAULT 1;
-- The defaults only fill existing rows; the schema has none.
ALTER TABLE "catalog_foods" ALTER COLUMN "allergens" DROP DEFAULT,
ALTER COLUMN "estimated_price" DROP DEFAULT,
ALTER COLUMN "estimated_price_quantity" DROP DEFAULT;

-- AlterTable: planner settings lose meal emphases and gain foods to avoid and the weekly budget.
ALTER TABLE "planner_settings" DROP COLUMN "meal_emphases",
ADD COLUMN "avoid_allergens" "Allergen"[] DEFAULT '{}',
ADD COLUMN "avoided_catalog_food_ids" UUID[] DEFAULT '{}',
ADD COLUMN "weekly_budget" DECIMAL(10,2);
ALTER TABLE "planner_settings" ALTER COLUMN "avoid_allergens" DROP DEFAULT,
ALTER COLUMN "avoided_catalog_food_ids" DROP DEFAULT;

-- Copy each user's budget across. Every user got one at sign-up; if any is missing,
-- SET NOT NULL below fails rather than inventing a budget.
UPDATE "planner_settings"
SET "weekly_budget" = "budgets"."weekly_amount"
FROM "budgets"
WHERE "budgets"."user_id" = "planner_settings"."user_id";

ALTER TABLE "planner_settings" ALTER COLUMN "weekly_budget" SET NOT NULL;

-- DropTable: the budget now lives on planner settings.
ALTER TABLE "budgets" DROP CONSTRAINT "budgets_user_id_fkey";
DROP TABLE "budgets";

-- DropEnum
DROP TYPE "MacroEmphasis";
