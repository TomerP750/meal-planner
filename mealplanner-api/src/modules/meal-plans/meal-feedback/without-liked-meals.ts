import type { MealPreferences } from './meal-feedback.service';

// A like for a meal already in the plan would contradict asking for different meals.
export function withoutLikedMeals(preferences: MealPreferences, mealNames: string[]): MealPreferences {
  return {
    ...preferences,
    likedMealNames: preferences.likedMealNames.filter((likedMealName) => !mealNames.includes(likedMealName)),
  };
}
