-- Rename basis to measured_per in place, keeping every row's value.
-- (Prisma generated DROP COLUMN + ADD COLUMN, which would lose the data.)

-- AlterTable
ALTER TABLE "catalog_foods" RENAME COLUMN "basis" TO "measured_per";

-- AlterTable
ALTER TABLE "planned_meal_items" RENAME COLUMN "basis" TO "measured_per";
