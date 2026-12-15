-- My Foods (users' own prices and custom foods) is postponed: plans use catalog
-- foods at their estimated prices. Nothing in the app wrote to this table.

/*
  Warnings:

  - You are about to drop the `user_foods` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "user_foods" DROP CONSTRAINT "user_foods_catalog_food_id_fkey";

-- DropForeignKey
ALTER TABLE "user_foods" DROP CONSTRAINT "user_foods_user_id_fkey";

-- DropTable
DROP TABLE "user_foods";
