-- Old meals without a name get their mealtime's label, which is what the web app showed for them.
UPDATE "planned_meals"
SET "name" = CASE "slot"
    WHEN 'BREAKFAST' THEN 'Breakfast'
    WHEN 'MID_MORNING' THEN 'Mid-morning'
    WHEN 'LUNCH' THEN 'Lunch'
    WHEN 'AFTERNOON' THEN 'Afternoon'
    WHEN 'DINNER' THEN 'Dinner'
    WHEN 'EVENING' THEN 'Evening'
    WHEN 'SNACK' THEN 'Snack'
END
WHERE "name" IS NULL;

-- AlterTable
ALTER TABLE "planned_meals" ALTER COLUMN "name" SET NOT NULL;
