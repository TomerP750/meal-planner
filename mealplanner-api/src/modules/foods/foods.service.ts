import { BadRequestException, Injectable } from '@nestjs/common';
import type { CatalogFood } from '../../generated/prisma/client';
import { CatalogFoodsRepository, type AllowedFoodsFilter } from './catalog-foods.repository';
import type { CatalogFoodDto, CatalogFoodsQueryDto } from './foods.schemas';

@Injectable()
export class FoodsService {
  constructor(private readonly catalogFoodsRepository: CatalogFoodsRepository) {}

  /** The catalog for picking foods to avoid, limited to one diet type when given. */
  async listCatalog({ dietType }: CatalogFoodsQueryDto): Promise<CatalogFoodDto[]> {
    const catalogFoods = await this.catalogFoodsRepository.findMany(dietType);
    return catalogFoods.map(toCatalogFoodDto);
  }

  /**
   * The catalog foods a plan may use (PRD FR-5): they fit the diet, contain no avoided
   * allergen and are not avoided by name. Full rows, for server-side planning.
   */
  listAllowedForPlanning(filter: AllowedFoodsFilter): Promise<CatalogFood[]> {
    return this.catalogFoodsRepository.findAllowed(filter);
  }

  /**
   * Checks that every id is a catalog food, so saving avoided or favorite foods fails with a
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
      throw new BadRequestException('Some foods are not in the catalog');
    }
  }
}

function toCatalogFoodDto({ id, name, category, dietTypes, allergens }: CatalogFood): CatalogFoodDto {
  return { id, name, category, dietTypes, allergens };
}
