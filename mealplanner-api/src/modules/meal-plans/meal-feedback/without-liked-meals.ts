import type { LikedAndDislikedMeals } from './meal-feedback.service';

// A like for a meal already in the plan would contradict asking for different meals.
export function withoutLikedMeals(
  { likedMealNames, dislikedMealNames }: LikedAndDislikedMeals,
  mealNames: string[],
): LikedAndDislikedMeals {
  return {
    likedMealNames: likedMealNames.filter(
      (likedMealName) => !mealNames.includes(likedMealName),
    ),
    dislikedMealNames,
  };
}
