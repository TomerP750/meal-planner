import { Injectable } from '@nestjs/common';
import type { MealPlan } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { mealPlanDetailsInclude, type MealPlanWithMeals } from './dto/meal-plans.dto';

// Every query is scoped to the owner, so another user's plan is never read or changed.
@Injectable()
export class MealPlansRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSavedByUserId(userId: string): Promise<MealPlan[]> {
    return this.prisma.mealPlan.findMany({
      where: { userId, savedAt: { not: null } },
      orderBy: { weekStartDate: 'desc' },
    });
  }

  findByIdForUser(id: string, userId: string): Promise<MealPlanWithMeals | null> {
    return this.prisma.mealPlan.findFirst({ where: { id, userId }, include: mealPlanDetailsInclude });
  }

  /** The user's plan for the week starting on that Sunday (midnight UTC); at most one exists. */
  findByWeekForUser(userId: string, weekStartDate: Date): Promise<MealPlanWithMeals | null> {
    return this.prisma.mealPlan.findUnique({
      where: { userId_weekStartDate: { userId, weekStartDate } },
      include: mealPlanDetailsInclude,
    });
  }

  markSaved(id: string): Promise<MealPlanWithMeals> {
    return this.prisma.mealPlan.update({
      where: { id },
      data: { savedAt: new Date() },
      include: mealPlanDetailsInclude,
    });
  }

  /** A meal's checkbox, only when the meal is in that plan and the plan belongs to the user. */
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

  async updateIsConsumed(mealId: string, isConsumed: boolean): Promise<boolean> {
    const meal = await this.prisma.plannedMeal.update({
      where: { id: mealId },
      data: { isConsumed },
      select: { isConsumed: true },
    });
    return meal.isConsumed;
  }

  /** Deletes the plan with its meals and items (cascade). Returns how many plans were deleted: 0 or 1. */
  async deleteByIdForUser(id: string, userId: string): Promise<number> {
    const { count } = await this.prisma.mealPlan.deleteMany({ where: { id, userId } });
    return count;
  }
}
