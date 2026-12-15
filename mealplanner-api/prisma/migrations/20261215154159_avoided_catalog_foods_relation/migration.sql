-- Replaces planner_settings.avoided_catalog_food_ids (a UUID array with no foreign
-- key) with the many-to-many "_AvoidedCatalogFoods" join table Prisma manages for
-- PlannerSettings.avoidedCatalogFoods. "A" is the catalog food, "B" the planner settings row.
--
-- Edited by hand from Prisma's output so existing rows survive: the join table is
-- created and filled from the array before the array column is dropped.

-- CreateTable
CREATE TABLE "_AvoidedCatalogFoods" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_AvoidedCatalogFoods_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_AvoidedCatalogFoods_B_index" ON "_AvoidedCatalogFoods"("B");

-- AddForeignKey
ALTER TABLE "_AvoidedCatalogFoods" ADD CONSTRAINT "_AvoidedCatalogFoods_A_fkey" FOREIGN KEY ("A") REFERENCES "catalog_foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AvoidedCatalogFoods" ADD CONSTRAINT "_AvoidedCatalogFoods_B_fkey" FOREIGN KEY ("B") REFERENCES "planner_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Copy each user's avoided foods across. The array had no foreign key, so ids that
-- are not in the catalog are skipped (the join), and repeated ids are linked once.
INSERT INTO "_AvoidedCatalogFoods" ("A", "B")
SELECT DISTINCT "catalog_foods"."id", "planner_settings"."id"
FROM "planner_settings"
CROSS JOIN LATERAL unnest("planner_settings"."avoided_catalog_food_ids") AS "avoided"("catalog_food_id")
JOIN "catalog_foods" ON "catalog_foods"."id" = "avoided"."catalog_food_id";

-- AlterTable: the links now live in the join table.
ALTER TABLE "planner_settings" DROP COLUMN "avoided_catalog_food_ids";
