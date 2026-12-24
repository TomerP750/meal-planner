import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { catalogFoodIdsInclude, type PlannerSettingsWithFoods } from './dto/planner-settings.dto';
import type { UpdatePlannerSettingsDto } from './planner-settings.schemas';

@Injectable()
export class PlannerSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<PlannerSettingsWithFoods | null> {
    return this.prisma.plannerSettings.findUnique({ where: { userId }, include: catalogFoodIdsInclude });
  }

  /**
   * Writes the sent sections in one update; a section left out keeps its columns.
   * Sent foodsToAvoid and favoriteFoodIds replace their links in the join tables (`set`).
   */
  updateByUserId(
    userId: string,
    {
      nutritionTargets,
      eatingStyle,
      foodsToAvoid,
      favoriteFoodIds,
      weeklyBudget,
      isAutoGenerateEnabled,
    }: UpdatePlannerSettingsDto,
  ): Promise<PlannerSettingsWithFoods> {
    return this.prisma.plannerSettings.update({
      where: { userId },
      data: {
        ...nutritionTargets,
        ...eatingStyle,
        weeklyBudget,
        isAutoGenerateEnabled,
        ...(foodsToAvoid && {
          avoidedAllergens: foodsToAvoid.allergens,
          avoidedCatalogFoods: { set: foodsToAvoid.catalogFoodIds.map((id) => ({ id })) },
        }),
        ...(favoriteFoodIds && {
          favoriteCatalogFoods: { set: favoriteFoodIds.map((id) => ({ id })) },
        }),
      },
      include: catalogFoodIdsInclude,
    });
  }
}
