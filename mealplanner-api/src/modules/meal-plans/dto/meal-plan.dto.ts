import type { MealPlan } from '../../../generated/prisma/client';
import type { NewMeal } from './meal-item.dto';

export type NewMealPlan = Omit<MealPlan, 'id' | 'savedAt' | 'createdAt' | 'updatedAt'> & { plannedMeals: NewMeal[] };
