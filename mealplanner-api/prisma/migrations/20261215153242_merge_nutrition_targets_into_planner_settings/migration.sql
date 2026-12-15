-- Merges each user's nutrition targets into planner settings (one row per user,
-- always created together at sign-up) and renames avoid_allergens to avoided_allergens.
--
-- Edited by hand from Prisma's output so existing rows survive:
--   - avoid_allergens is renamed in place instead of dropped and re-added;
--   - the target columns start nullable, are filled from "nutrition_targets", then
--     become NOT NULL, before that table is dropped.

-- RenameColumn
ALTER TABLE "planner_settings" RENAME COLUMN "avoid_allergens" TO "avoided_allergens";

-- AlterTable: the goal and daily targets move onto planner settings.
ALTER TABLE "planner_settings" ADD COLUMN "goal_type" "GoalType",
ADD COLUMN "target_kcal" DOUBLE PRECISION,
ADD COLUMN "protein_g" DOUBLE PRECISION,
ADD COLUMN "carbs_g" DOUBLE PRECISION,
ADD COLUMN "fat_g" DOUBLE PRECISION;

-- Copy each user's targets across. Every user got them at sign-up; if any are missing,
-- SET NOT NULL below fails rather than inventing targets.
UPDATE "planner_settings"
SET "goal_type" = "nutrition_targets"."goal_type",
    "target_kcal" = "nutrition_targets"."target_kcal",
    "protein_g" = "nutrition_targets"."protein_g",
    "carbs_g" = "nutrition_targets"."carbs_g",
    "fat_g" = "nutrition_targets"."fat_g"
FROM "nutrition_targets"
WHERE "nutrition_targets"."user_id" = "planner_settings"."user_id";

ALTER TABLE "planner_settings" ALTER COLUMN "goal_type" SET NOT NULL,
ALTER COLUMN "target_kcal" SET NOT NULL,
ALTER COLUMN "protein_g" SET NOT NULL,
ALTER COLUMN "carbs_g" SET NOT NULL,
ALTER COLUMN "fat_g" SET NOT NULL;

-- DropTable: the targets now live on planner settings.
ALTER TABLE "nutrition_targets" DROP CONSTRAINT "nutrition_targets_user_id_fkey";
DROP TABLE "nutrition_targets";
