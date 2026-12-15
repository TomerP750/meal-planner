import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CatalogFoodsRepository {
  constructor(private readonly prisma: PrismaService) {}

  countByIds(catalogFoodIds: string[]): Promise<number> {
    return this.prisma.catalogFood.count({ where: { id: { in: catalogFoodIds } } });
  }
}
