import { Injectable } from '@nestjs/common';
import type {
  Allergen,
  CatalogFood,
  DietType,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export type AllowedFoodsFilter = {
  dietTypes: DietType[];
  avoidedAllergens: Allergen[];
  avoidedCatalogFoodIds: string[];
};

@Injectable()
export class FoodsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Every catalog food, or only those that fit `dietType` when given, by category then name. */
  findMany(dietType?: DietType): Promise<CatalogFood[]> {
    return this.prisma.catalogFood.findMany({
      where: dietType ? { dietTypes: { has: dietType } } : {},
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /** Foods that fit every given diet, contain none of the avoided allergens and are not avoided by id. */
  findAllowed({
    dietTypes,
    avoidedAllergens,
    avoidedCatalogFoodIds,
  }: AllowedFoodsFilter): Promise<CatalogFood[]> {
    return this.prisma.catalogFood.findMany({
      where: {
        dietTypes: { hasEvery: dietTypes },
        NOT: { allergens: { hasSome: avoidedAllergens } },
        id: { notIn: avoidedCatalogFoodIds },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  countByIds(catalogFoodIds: string[]): Promise<number> {
    return this.prisma.catalogFood.count({
      where: { id: { in: catalogFoodIds } },
    });
  }
}
