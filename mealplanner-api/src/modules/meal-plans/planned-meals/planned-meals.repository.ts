import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

// Only what touches a single meal. Meals are created and replaced together with their plan, in MealPlansRepository.
@Injectable()
export class PlannedMealsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMealIsConsumedForUser(
    mealId: string,
    mealPlanId: string,
    userId: string,
  ): Promise<{ isConsumed: boolean } | null> {
    return this.prisma.plannedMeal.findFirst({
      where: { id: mealId, mealPlanId, mealPlan: { userId } },
      select: { isConsumed: true },
    });
  }

  findMealNameForUser(
    mealId: string,
    mealPlanId: string,
    userId: string,
  ): Promise<{ name: string | null } | null> {
    return this.prisma.plannedMeal.findFirst({
      where: { id: mealId, mealPlanId, mealPlan: { userId } },
      select: { name: true },
    });
  }

  async updateIsConsumed(
    mealId: string,
    isConsumed: boolean,
  ): Promise<boolean> {
    const meal = await this.prisma.plannedMeal.update({
      where: { id: mealId },
      data: { isConsumed },
      select: { isConsumed: true },
    });
    return meal.isConsumed;
  }
}
