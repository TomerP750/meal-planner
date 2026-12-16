-- Rename the meal plan status values in place, keeping any stored rows.
-- Written by hand: Prisma would drop and recreate the enum, which fails on used values.

-- AlterEnum
ALTER TYPE "MealPlanStatus" RENAME VALUE 'SUCCESSFUL' TO 'MEETS_TARGETS';

-- AlterEnum
ALTER TYPE "MealPlanStatus" RENAME VALUE 'BEST_EFFORT' TO 'MISSES_TARGETS';
