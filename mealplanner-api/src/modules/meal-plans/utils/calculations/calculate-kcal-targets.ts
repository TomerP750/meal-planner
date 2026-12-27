import { mealTimeCount } from '@mealplanner/shared';
import type { GenerationSettings } from '../../meal-plans.types';

export function calculateMealKcalTarget(settings: GenerationSettings): number {
  return (
    settings.targetKcal /
    mealTimeCount(settings.mealsPerDay, settings.includeSnack)
  );
}
