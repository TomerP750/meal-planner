-- Replace the consumed_at timestamp with an is_consumed checkbox, keeping existing ticks.
-- Written by hand: Prisma would drop consumed_at without copying it.

-- AlterTable
ALTER TABLE "planned_meals" ADD COLUMN "is_consumed" BOOLEAN NOT NULL DEFAULT false;

-- Copy existing ticks
UPDATE "planned_meals" SET "is_consumed" = "consumed_at" IS NOT NULL;

-- AlterTable
ALTER TABLE "planned_meals" DROP COLUMN "consumed_at";
