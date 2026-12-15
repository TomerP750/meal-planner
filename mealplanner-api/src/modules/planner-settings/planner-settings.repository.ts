import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { avoidedCatalogFoodIdsInclude, type PlannerSettingsWithAvoidedFoods } from './dto/planner-settings.dto';
import type { UpdatePlannerSettingsDto } from './planner-settings.schemas';

@Injectable()
export class PlannerSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<PlannerSettingsWithAvoidedFoods | null> {
    return this.prisma.plannerSettings.findUnique({ where: { userId }, include: avoidedCatalogFoodIdsInclude });
  }

  /**
   * Updates the sent fields in one write. A sent avoidedCatalogFoodIds list replaces
   * the user's links in the join table (`set`); leaving it out keeps them.
   */
  updateByUserId(
    userId: string,
    { avoidedCatalogFoodIds, ...columns }: UpdatePlannerSettingsDto,
  ): Promise<PlannerSettingsWithAvoidedFoods> {
    return this.prisma.plannerSettings.update({
      where: { userId },
      data: {
        ...columns,
        ...(avoidedCatalogFoodIds && {
          avoidedCatalogFoods: { set: avoidedCatalogFoodIds.map((id) => ({ id })) },
        }),
      },
      include: avoidedCatalogFoodIdsInclude,
    });
  }
}
