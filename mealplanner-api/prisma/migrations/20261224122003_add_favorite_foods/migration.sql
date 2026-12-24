-- CreateTable
CREATE TABLE "_FavoriteCatalogFoods" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_FavoriteCatalogFoods_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_FavoriteCatalogFoods_B_index" ON "_FavoriteCatalogFoods"("B");

-- AddForeignKey
ALTER TABLE "_FavoriteCatalogFoods" ADD CONSTRAINT "_FavoriteCatalogFoods_A_fkey" FOREIGN KEY ("A") REFERENCES "catalog_foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FavoriteCatalogFoods" ADD CONSTRAINT "_FavoriteCatalogFoods_B_fkey" FOREIGN KEY ("B") REFERENCES "planner_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
