import type {
    ActivityLevel,
    Allergen,
    DietType,
    EquationOption,
    FoodCategory,
    GoalType,
    MealTime,
    VarietyStyle,
} from "@mealplanner/shared";

// Display labels for the shared planner enums. The enums hold stable codes; wording lives in the web app.
// TEMPORARY
export const EQUATION_LABELS: Record<EquationOption, string> = {
    MALE: "Male",
    FEMALE: "Female",
};

export const ACTIVITY_OPTIONS: Record<ActivityLevel, { label: string; description: string }> = {
    SEDENTARY: { label: "Sedentary", description: "Little or no exercise, mostly sitting" },
    LIGHT: { label: "Lightly active", description: "Light exercise 1–3 days a week" },
    MODERATE: { label: "Moderately active", description: "Moderate exercise 3–5 days a week" },
    ACTIVE: { label: "Very active", description: "Hard exercise 6–7 days a week" },
    VERY_ACTIVE: { label: "Extremely active", description: "Hard daily training or a physical job" },
};

export const GOAL_OPTIONS: Record<GoalType, { label: string; description: string }> = {
    LOSE_FAT: { label: "Lose fat", description: "Reduce body fat over time" },
    MAINTAIN: { label: "Maintain", description: "Keep your current weight" },
    GAIN_MUSCLE: { label: "Gain muscle", description: "Build muscle over time" },
};

export const MEAL_TIME_LABELS: Record<MealTime, string> = {
    BREAKFAST: "Breakfast",
    MID_MORNING: "Mid-morning",
    LUNCH: "Lunch",
    AFTERNOON: "Afternoon",
    DINNER: "Dinner",
    EVENING: "Evening",
    SNACK: "Snack",
};

export const DIET_OPTIONS: Record<DietType, { label: string; description: string }> = {
    OMNIVORE: { label: "Omnivore", description: "Everything, including meat and fish" },
    VEGETARIAN: { label: "Vegetarian", description: "No meat or fish" },
    VEGAN: { label: "Vegan", description: "No animal products" },
    PESCATARIAN: { label: "Pescatarian", description: "Fish, but no other meat" },
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
    GLUTEN: "Gluten",
    MILK: "Milk",
    EGGS: "Eggs",
    PEANUTS: "Peanuts",
    TREE_NUTS: "Tree nuts",
    FISH: "Fish",
    SHELLFISH: "Shellfish",
    SOY: "Soy",
    SESAME: "Sesame",
};

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
    PROTEIN: "Protein",
    CARBOHYDRATE: "Carbs",
    DAIRY: "Dairy",
    FAT: "Fat",
    FRUIT_VEGETABLE: "Fruit and veg",
    OTHER: "Other",
};

export const VARIETY_OPTIONS: Record<VarietyStyle, { label: string; description: string }> = {
    MEAL_PREP: { label: "Meal prep", description: "The same meals repeat, so shopping and cooking are easier" },
    VARIETY: { label: "Variety", description: "Different meals across the week" },
};
