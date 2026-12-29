import { AiService } from '@nestjs/ai';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { calculateMealsCost } from '../utils/calculate-cost';
import { listMealNames } from '../meal-feedback/list-meal-names';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import type { ResizedMeal, WeekPlanData } from '../meal-plans.types';
import type { GeneratedMeal } from './llm/meal-plan-llm.schemas';
import type { MealPlanPromptData } from './llm/meal-plan.prompts';
import { MAX_ATTEMPTS, requestWeekMeals } from './llm/request-meals';
import { PlanningDataLoader } from './planning-data-loader';
import {
  calculateMealKcalTarget,
  resizeMealsToKcalTarget,
} from './utils/calculate-portions';
import { buildWeekPlanData } from './utils/meal-plan-builder';

const OVER_BUDGET_MESSAGE =
  'We could not find a plan within your weekly budget. Try a higher budget or fewer foods to avoid.';

@Injectable()
export class WeekGenerator {
  constructor(
    private readonly planningDataLoader: PlanningDataLoader,
    private readonly ai: AiService,
  ) {}

  /** Creates a week and checks its cost. While it is over budget, tries again. Only regenerate has an old plan. */
  async generateWeekPlan(
    userId: string,
    oldPlan?: MealPlanEntity,
  ): Promise<WeekPlanData> {
    
    const eatenMeals: PlannedMealEntity[] = oldPlan
      ? oldPlan.plannedMeals.filter(({ isConsumed }) => isConsumed)
      : [];
    const mealNamesToAvoid: string[] = oldPlan ? listMealNames(oldPlan) : [];
    const promptData: MealPlanPromptData =
      await this.planningDataLoader.loadPlanningData(userId, mealNamesToAvoid);
    const { settings, foods } = promptData;
    const mealKcalTarget: number = calculateMealKcalTarget(settings);
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const generatedMeals: GeneratedMeal[] = await requestWeekMeals(this.ai, {
        ...promptData,
        overBudgetWeeklyCost,
      });
      const resizedMeals: ResizedMeal[] = resizeMealsToKcalTarget(
        generatedMeals,
        foods,
        mealKcalTarget,
      );
      const weekPlan: WeekPlanData = buildWeekPlanData(
        settings,
        resizedMeals,
        eatenMeals,
      );
      const weeklyCost: Prisma.Decimal = calculateMealsCost([
        ...weekPlan.plannedMeals,
        ...eatenMeals,
      ]);
      if (weeklyCost.lte(weekPlan.weeklyBudget)) {
        return weekPlan;
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(OVER_BUDGET_MESSAGE);
  }
}
