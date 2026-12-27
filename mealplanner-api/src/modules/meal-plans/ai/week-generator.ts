import { AiService } from '@nestjs/ai';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { listMealNames } from '../meal-feedback/list-meal-names';
import type {
  MealPlanEntity,
  PlannedMealEntity,
} from '../meal-plans.repository';
import type { WeekPlanData } from '../meal-plans.types';
import { calculateMealKcalTarget } from '../utils/calculations/calculate-kcal-targets';
import { calculatePortions } from '../utils/calculations/calculate-portions';
import { calculateMealsCost } from '../utils/calculations/calculate-totals';
import {
  buildMealPlanData,
  skipAlreadyEatenMealTimes,
} from '../utils/meal-plan-builder';
import type { MealPlanPromptData } from './meal-plan.prompts';
import { PromptDataLoader } from './prompt-data-loader';
import { MAX_ATTEMPTS, requestGeneratedMeals } from './request-meals';

const OVER_BUDGET_MESSAGE =
  'We could not find a plan within your weekly budget. Try a higher budget or fewer foods to avoid.';

@Injectable()
export class WeekGenerator {
  constructor(
    private readonly promptDataLoader: PromptDataLoader,
    private readonly ai: AiService,
  ) {}

  /** Creates a week and checks its cost. While it is over budget, tries again. Only regenerate has an old plan. */
  async buildWeekPlan(
    userId: string,
    oldPlan?: MealPlanEntity,
  ): Promise<WeekPlanData> {
    const eatenMeals = oldPlan
      ? oldPlan.plannedMeals.filter(({ isConsumed }) => isConsumed)
      : [];
    const mealNamesToAvoid = oldPlan ? listMealNames(oldPlan) : [];
    const promptData = await this.promptDataLoader.loadPromptData(
      userId,
      mealNamesToAvoid,
    );
    let overBudgetWeeklyCost: Prisma.Decimal | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const weekPlan = await this.fillWeekWithNewMeals(
        { ...promptData, overBudgetWeeklyCost },
        eatenMeals,
      );
      const weeklyCost = calculateMealsCost([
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

  private async fillWeekWithNewMeals(
    promptData: MealPlanPromptData,
    eatenMeals: PlannedMealEntity[],
  ): Promise<WeekPlanData> {
    const { settings, foods } = promptData;
    const generatedMeals = await requestGeneratedMeals(this.ai, promptData);
    const sizedMeals = calculatePortions(
      generatedMeals,
      foods,
      calculateMealKcalTarget(settings),
    );
    const weekPlan = buildMealPlanData(settings, sizedMeals);
    const newMeals = skipAlreadyEatenMealTimes(
      weekPlan.plannedMeals,
      eatenMeals,
    );
    return { ...weekPlan, plannedMeals: newMeals };
  }
}
