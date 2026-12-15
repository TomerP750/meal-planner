import { BadRequestException, Injectable } from '@nestjs/common';
import type { CatalogFood } from '../../generated/prisma/client';
import { CatalogFoodsRepository } from './catalog-foods.repository';
import type { CatalogFoodResponse, CatalogFoodsQueryDto } from './foods.schemas';

@Injectable()
export class FoodsService {
  constructor(private readonly catalogFoodsRepository: CatalogFoodsRepository) {}

  /** The catalog for picking foods to avoid, limited to one diet type when given. */
  async listCatalog({ dietType }: CatalogFoodsQueryDto): Promise<CatalogFoodResponse[]> {
    const catalogFoods = await this.catalogFoodsRepository.findMany(dietType);
    return catalogFoods.map(toCatalogFoodResponse);
  }

  /**
   * Checks that every id is a catalog food, so saving foods to avoid fails with a
   * clear message instead of a foreign key error. Ids must be unique (the schemas
   * reject duplicates), since the check compares counts.
   * @throws BadRequestException when any id is not in the catalog.
   */
  async assertCatalogFoodsExist(catalogFoodIds: string[]): Promise<void> {
    if (catalogFoodIds.length === 0) {
      return;
    }
    const existingCount = await this.catalogFoodsRepository.countByIds(catalogFoodIds);
    if (existingCount !== catalogFoodIds.length) {
      throw new BadRequestException('Some foods to avoid are not in the catalog');
    }
  }
}

function toCatalogFoodResponse({ id, name, category, dietTypes, allergens }: CatalogFood): CatalogFoodResponse {
  return { id, name, category, dietTypes, allergens };
}
