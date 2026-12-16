-- Plan status and day tolerances removed for now (decided 2026-12-16): the plan
-- shows each day's totals next to its targets instead. Existing status values are lost.

-- AlterTable
ALTER TABLE "meal_plans" DROP COLUMN "status";

-- DropEnum
DROP TYPE "MealPlanStatus";
