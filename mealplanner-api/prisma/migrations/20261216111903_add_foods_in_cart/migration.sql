-- CreateTable
CREATE TABLE "_FoodsInCart" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_FoodsInCart_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_FoodsInCart_B_index" ON "_FoodsInCart"("B");

-- AddForeignKey
ALTER TABLE "_FoodsInCart" ADD CONSTRAINT "_FoodsInCart_A_fkey" FOREIGN KEY ("A") REFERENCES "catalog_foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FoodsInCart" ADD CONSTRAINT "_FoodsInCart_B_fkey" FOREIGN KEY ("B") REFERENCES "meal_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
