import { Injectable } from '@nestjs/common';
import type { MealPlan } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  mealPlanDetailsInclude,
  type CreateMealPlanData,
  type CreatePlannedMealData,
  type MealPlanWithMeals,
  type ReplacePlannedMealData,
} from './dto/meal-plans.dto';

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

  /**
   * Creates the plan as a draft (savedAt null), with its meals and their items, in one
   * statement, so it is stored whole or not at all. A second plan for the same user and
   * week fails on the unique index (P2002), which PrismaExceptionFilter answers with 409.
   */
  create({ plannedMeals, ...plan }: CreateMealPlanData): Promise<MealPlanWithMeals> {
    return this.prisma.mealPlan.create({
      data: { ...plan, plannedMeals: { create: toNestedMealsCreate(plannedMeals) } },
      include: mealPlanDetailsInclude,
    });
  }

  /**
   * Replaces the plan's settings snapshot and all its meals, and makes it a draft again
   * (savedAt null), in one statement: the old meals are deleted and the new ones created
   * together, so a failure leaves the old plan whole. The owner and week never change.
   */
  replaceMeals(
    id: string,
    // userId and weekStartDate are taken out so they are never written.
    { plannedMeals, userId: _userId, weekStartDate: _weekStartDate, ...snapshot }: CreateMealPlanData,
  ): Promise<MealPlanWithMeals> {
    return this.prisma.mealPlan.update({
      where: { id },
      data: {
        ...snapshot,
        savedAt: null,
        plannedMeals: { deleteMany: {}, create: toNestedMealsCreate(plannedMeals) },
      },
      include: mealPlanDetailsInclude,
    });
  }

  /**
   * Replaces one meal's name and items (a swap), in one statement: its old items are
   * deleted and the new ones created together. Its day, slot and eaten flag stay.
   * Returns the whole plan, as the swap route answers with it.
   */
  replaceMeal({
    mealPlanId,
    mealId,
    meal: { name, items },
  }: {
    mealPlanId: string;
    mealId: string;
    meal: ReplacePlannedMealData;
  }): Promise<MealPlanWithMeals> {
    return this.prisma.mealPlan.update({
      where: { id: mealPlanId },
      data: {
        plannedMeals: {
          update: { where: { id: mealId }, data: { name, items: { deleteMany: {}, create: items } } },
        },
      },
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

// Each new meal with its items, as a nested Prisma create.
function toNestedMealsCreate(plannedMeals: CreatePlannedMealData[]) {
  return plannedMeals.map(({ items, ...meal }) => ({ ...meal, items: { create: items } }));
}
