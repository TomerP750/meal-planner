import type { Prisma } from '../../../generated/prisma/client';
import { calculateItemCost, sumCosts, type CostAmounts } from './calculate-totals';

/** The cost of every item of every meal, as an exact Decimal. Works for stored and new meals. */
export function calculateWeeklyCost(meals: { items: CostAmounts[] }[]): Prisma.Decimal {
  return sumCosts(meals.flatMap(({ items }) => items.map(calculateItemCost)));
}

/** True when the week's cost is at most the budget. The unrounded cost is compared. */
export function isWithinBudget(weeklyCost: Prisma.Decimal, weeklyBudget: Prisma.Decimal): boolean {
  return weeklyCost.lte(weeklyBudget);
}
