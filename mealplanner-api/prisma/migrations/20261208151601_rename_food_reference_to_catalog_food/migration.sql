/*
  Warnings:

  - You are about to drop the column `food_reference_id` on the `user_foods` table. All the data in the column will be lost.
  - You are about to drop the `food_references` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[user_id,catalog_food_id]` on the table `user_foods` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "user_foods" DROP CONSTRAINT "user_foods_food_reference_id_fkey";

-- DropIndex
DROP INDEX "user_foods_user_id_food_reference_id_key";

-- AlterTable
ALTER TABLE "user_foods" DROP COLUMN "food_reference_id",
ADD COLUMN     "catalog_food_id" UUID;

-- DropTable
DROP TABLE "food_references";

-- CreateTable
CREATE TABLE "catalog_foods" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "basis" "NutritionBasis" NOT NULL,
    "kcal" DOUBLE PRECISION NOT NULL,
    "protein_g" DOUBLE PRECISION NOT NULL,
    "carbs_g" DOUBLE PRECISION NOT NULL,
    "fat_g" DOUBLE PRECISION NOT NULL,
    "slots" "MealSlot"[],
    "diet_types" "DietType"[],
    "portion_step" DOUBLE PRECISION NOT NULL,
    "min_portion" DOUBLE PRECISION NOT NULL,
    "max_portion" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "catalog_foods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "catalog_foods_name_key" ON "catalog_foods"("name");

-- CreateIndex
CREATE UNIQUE INDEX "user_foods_user_id_catalog_food_id_key" ON "user_foods"("user_id", "catalog_food_id");

-- AddForeignKey
ALTER TABLE "user_foods" ADD CONSTRAINT "user_foods_catalog_food_id_fkey" FOREIGN KEY ("catalog_food_id") REFERENCES "catalog_foods"("id") ON DELETE SET NULL ON UPDATE CASCADE;
