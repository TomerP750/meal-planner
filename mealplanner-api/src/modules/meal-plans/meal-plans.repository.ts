import { Injectable } from '@nestjs/common';
import { Prisma, type MealPlan } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { ReplaceMealData, CreateMealData, CreateMealPlanData } from './meal-plans.types';

// Meals by day, then mealtime (enum order: breakfast first); items by name.
const mealPlanInclude = {
  plannedMeals: {
    orderBy: [{ dayIndex: 'asc' }, { mealTime: 'asc' }],
    include: { items: { orderBy: { name: 'asc' } } },
  },
} satisfies Prisma.MealPlanInclude;

/** A plan as the repository reads it: with its meals and their items. */
export type MealPlanEntity = Prisma.MealPlanGetPayload<{ include: typeof mealPlanInclude }>;
export type PlannedMealEntity = MealPlanEntity['plannedMeals'][number];

@Injectable()
export class MealPlansRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSavedByUserId(userId: string): Promise<MealPlan[]> {
    return this.prisma.mealPlan.findMany({
      where: { userId, savedAt: { not: null } },
      orderBy: { weekStartDate: 'desc' },
    });
  }

  findByIdForUser(id: string, userId: string): Promise<MealPlanEntity | null> {
    return this.prisma.mealPlan.findFirst({ where: { id, userId }, include: mealPlanInclude });
  }

  findByWeekForUser(userId: string, weekStartDate: Date): Promise<MealPlanEntity | null> {
    return this.prisma.mealPlan.findUnique({
      where: { userId_weekStartDate: { userId, weekStartDate } },
      include: mealPlanInclude,
    });
  }

  /** Creates a draft in one statement. A second plan for the same week fails with P2002 (409). */
  create({ plannedMeals, ...plan }: CreateMealPlanData): Promise<MealPlanEntity> {
    return this.prisma.mealPlan.create({
      data: { ...plan, plannedMeals: { create: toNestedMealsCreate(plannedMeals) } },
      include: mealPlanInclude,
    });
  }

  /** Replaces the settings and every meal not eaten yet in one statement, and makes the plan a draft again. */
  replaceMeals(
    id: string,
    // The owner and week never change.
    { plannedMeals, userId: _userId, weekStartDate: _weekStartDate, ...snapshot }: CreateMealPlanData,
  ): Promise<MealPlanEntity> {
    return this.prisma.mealPlan.update({
      where: { id },
      data: {
        ...snapshot,
        savedAt: null,
        plannedMeals: { deleteMany: { isConsumed: false }, create: toNestedMealsCreate(plannedMeals) },
      },
      include: mealPlanInclude,
    });
  }

  /**
   * Replaces one meal's name and items in one statement and returns the whole plan.
   * Returns null when the meal was marked as eaten after the caller checked it.
   */
  async replaceMeal({
    mealPlanId,
    mealId,
    meal: { name, items },
  }: {
    mealPlanId: string;
    mealId: string;
    meal: ReplaceMealData;
  }): Promise<MealPlanEntity | null> {
    try {
      return await this.prisma.mealPlan.update({
        where: { id: mealPlanId },
        data: {
          plannedMeals: {
            update: {
              where: { id: mealId, isConsumed: false },
              data: { name, items: { deleteMany: {}, create: items } },
            },
          },
        },
        include: mealPlanInclude,
      });
    } catch (error) {
      if (isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  markSaved(id: string): Promise<MealPlanEntity> {
    return this.prisma.mealPlan.update({
      where: { id },
      data: { savedAt: new Date() },
      include: mealPlanInclude,
    });
  }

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

  findMealNameForUser(mealId: string, mealPlanId: string, userId: string): Promise<{ name: string | null } | null> {
    return this.prisma.plannedMeal.findFirst({
      where: { id: mealId, mealPlanId, mealPlan: { userId } },
      select: { name: true },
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

  /** Returns how many plans were deleted (0 or 1); meals and items go with it (cascade). */
  async deleteByIdForUser(id: string, userId: string): Promise<number> {
    const { count } = await this.prisma.mealPlan.deleteMany({ where: { id, userId } });
    return count;
  }
}

function toNestedMealsCreate(plannedMeals: CreateMealData[]) {
  return plannedMeals.map(({ items, ...meal }) => ({ ...meal, items: { create: items } }));
}

function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
