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
   * Sent foodsToAvoid replace their links in the join table (`set`) and leave the favorites.
   */
  updateByUserId(
    userId: string,
    {
      nutritionTargets,
      eatingStyle,
      foodsToAvoid,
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
          favoriteCatalogFoods: { disconnect: foodsToAvoid.catalogFoodIds.map((id) => ({ id })) },
        }),
      },
      include: catalogFoodIdsInclude,
    });
  }

  /** Links the food as a favorite and stops avoiding it, in one update. */
  async addFavoriteFood(userId: string, catalogFoodId: string): Promise<void> {
    await this.prisma.plannerSettings.update({
      where: { userId },
      data: {
        favoriteCatalogFoods: { connect: { id: catalogFoodId } },
        avoidedCatalogFoods: { disconnect: { id: catalogFoodId } },
      },
    });
  }

  async removeFavoriteFood(userId: string, catalogFoodId: string): Promise<void> {
    await this.prisma.plannerSettings.update({
      where: { userId },
      data: { favoriteCatalogFoods: { disconnect: { id: catalogFoodId } } },
    });
  }
}
