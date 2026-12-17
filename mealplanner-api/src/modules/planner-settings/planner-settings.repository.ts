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
   * Writes the sent sections in one update; a section left out keeps its columns.
   * A sent foodsToAvoid replaces both the allergens and the links in the join table (`set`).
   */
  updateByUserId(
    userId: string,
    { nutritionTargets, eatingStyle, foodsToAvoid, weeklyBudget, isAutoGenerateEnabled }: UpdatePlannerSettingsDto,
  ): Promise<PlannerSettingsWithAvoidedFoods> {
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
      },
      include: avoidedCatalogFoodIdsInclude,
    });
  }
}
