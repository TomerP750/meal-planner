import { AiService } from '@nestjs/ai';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { listMealNames } from '../meal-feedback/list-meal-names';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import type { ReplaceMealData } from '../meal-plans.types';
import { calculatePortions } from '../utils/calculations/calculate-portions';
import {
  calculateMealNutritionValues,
  calculateMealsCost,
} from '../utils/calculations/calculate-totals';
import type { SwapPromptData } from './meal-plan.prompts';
import { PromptDataLoader } from './prompt-data-loader';
import { MAX_ATTEMPTS, requestSwappedMeal } from './request-meals';

const SWAP_OVER_BUDGET_MESSAGE =
  'We could not find a new meal within your weekly budget, so your plan was not changed.';

@Injectable()
export class MealSwapper {
  constructor(
    private readonly promptDataLoader: PromptDataLoader,
    private readonly ai: AiService,
  ) {}

  /** Creates one new meal and checks the week's cost with it. While it is over budget, tries again. */
  async buildSwappedMeal(
    plan: MealPlanEntity,
    replacedMeal: PlannedMealEntity,
  ): Promise<ReplaceMealData> {
    const promptData = await this.loadSwapPromptData(plan, replacedMeal);
    const otherMeals = plan.plannedMeals.filter(
      ({ id }) => id !== replacedMeal.id,
    );
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const newMeal = await this.createSwappedMeal({
        ...promptData,
        overBudgetWeeklyCost,
      });
      const weeklyCost = calculateMealsCost([...otherMeals, newMeal]);
      if (weeklyCost.lte(plan.weeklyBudget)) {
        return newMeal;
      }
      overBudgetWeeklyCost = weeklyCost;
    }
    throw new UnprocessableEntityException(SWAP_OVER_BUDGET_MESSAGE);
  }

  private async createSwappedMeal(
    promptData: SwapPromptData,
  ): Promise<ReplaceMealData> {
    const { foods, replacedMealNutrition } = promptData;
    const generatedMeal = await requestSwappedMeal(this.ai, promptData);
    const [sizedMeal] = calculatePortions(
      [generatedMeal],
      foods,
      replacedMealNutrition.kcal,
    );
    return { name: sizedMeal.name, items: sizedMeal.items };
  }

  private async loadSwapPromptData(
    plan: MealPlanEntity,
    replacedMeal: PlannedMealEntity,
  ): Promise<SwapPromptData> {
    const promptData = await this.promptDataLoader.loadPromptData(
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
