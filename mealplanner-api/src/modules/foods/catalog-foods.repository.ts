import { Injectable } from '@nestjs/common';
import type { CatalogFood, DietType } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CatalogFoodsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Every catalog food, or only those that fit `dietType` when given, by category then name. */
  findMany(dietType?: DietType): Promise<CatalogFood[]> {
    return this.prisma.catalogFood.findMany({
      where: dietType ? { dietTypes: { has: dietType } } : {},
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  countByIds(catalogFoodIds: string[]): Promise<number> {
    return this.prisma.catalogFood.count({ where: { id: { in: catalogFoodIds } } });
  }
}
