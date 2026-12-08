import { z } from 'zod';
import { moneySchema } from '../common/money.schemas';

// Onboarding step 6: weekly food budget, a decimal string (PRD FR-4).

export const budgetSchema = z.strictObject({
  weeklyAmount: moneySchema,
});

export type BudgetInput = z.infer<typeof budgetSchema>;
