/*
  Warnings:

  - You are about to drop the `_FoodsInCart` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_FoodsInCart" DROP CONSTRAINT "_FoodsInCart_A_fkey";

-- DropForeignKey
ALTER TABLE "_FoodsInCart" DROP CONSTRAINT "_FoodsInCart_B_fkey";

-- DropTable
DROP TABLE "_FoodsInCart";
