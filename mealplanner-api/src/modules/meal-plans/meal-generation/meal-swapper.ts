import { AiService } from '@nestjs/ai';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { listMealNames } from '../meal-feedback/list-meal-names';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import type { ReplaceMealData } from '../meal-plans.types';
import { resizeMealsToKcalTarget } from './utils/calculate-portions';
import { calculateMealsCost } from '../utils/calculate-cost';
import { calculateMealNutritionValues } from '../utils/calculate-nutrition';
import type { SwapPromptData } from './llm/meal-plan.prompts';
import { PlanningDataLoader } from './planning-data-loader';
import { MAX_ATTEMPTS, requestNewMeal } from './llm/request-meals';

const SWAP_OVER_BUDGET_MESSAGE =
  'We could not find a new meal within your weekly budget, so your plan was not changed.';

@Injectable()
export class MealSwapper {
  constructor(
    private readonly planningDataLoader: PlanningDataLoader,
    private readonly ai: AiService,
  ) {}

  /** Creates one new meal and checks the week's cost with it. While it is over budget, tries again. */
  async generateNewMeal(
    plan: MealPlanEntity,
    replacedMeal: PlannedMealEntity,
  ): Promise<ReplaceMealData> {
    const promptData = await this.loadSwapPromptData(plan, replacedMeal);
    const { foods, replacedMealNutrition } = promptData;
    const otherMeals = plan.plannedMeals.filter(
      ({ id }) => id !== replacedMeal.id,
    );
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const generatedMeal = await requestNewMeal(this.ai, {
        ...promptData,
        overBudgetWeeklyCost,
      });
      const [resizedMeal] = resizeMealsToKcalTarget(
        [generatedMeal],
        foods,
        replacedMealNutrition.kcal,
      );
      const newMeal = { name: resizedMeal.name, items: resizedMeal.items };
      const weeklyCost = calculateMealsCost([...otherMeals, newMeal]);
      if (weeklyCost.lte(plan.weeklyBudget)) {
        return newMeal;
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(SWAP_OVER_BUDGET_MESSAGE);
  }

  private async loadSwapPromptData(
    plan: MealPlanEntity,
    replacedMeal: PlannedMealEntity,
  ): Promise<SwapPromptData> {
    const promptData = await this.planningDataLoader.loadPlanningData(
      plan.userId,
      listMealNames(plan),
      plan.dietType,
    );
    return {
      ...promptData,
      settings: plan,
      mealTime: replacedMeal.mealTime,
      replacedMealName: replacedMeal.name,
      replacedMealNutrition: calculateMealNutritionValues(replacedMeal),
    };
  }
}
