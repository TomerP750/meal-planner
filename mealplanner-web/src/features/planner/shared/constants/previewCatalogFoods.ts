import type { CatalogFoodResponse, DietType } from "@mealplanner/shared";

// TEMPORARY: a slice of the seeded catalog (mealplanner-api/prisma/seed.ts) so the foods-to-avoid fields can be built
// before GET /api/planner/foods/catalog exists. Replace with the API call; the IDs here are fake.

const VEGAN: DietType[] = ["OMNIVORE", "VEGETARIAN", "VEGAN", "PESCATARIAN"];
const VEGETARIAN: DietType[] = ["OMNIVORE", "VEGETARIAN", "PESCATARIAN"];
const FISH: DietType[] = ["OMNIVORE", "PESCATARIAN"];
const MEAT: DietType[] = ["OMNIVORE"];

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
// TEMPORARY
export const PREVIEW_CATALOG_FOODS: CatalogFoodResponse[] = [
    { id: id(1), name: "Chicken breast", category: "PROTEIN", dietTypes: MEAT, allergens: [] },
    { id: id(2), name: "Turkey breast", category: "PROTEIN", dietTypes: MEAT, allergens: [] },
    { id: id(3), name: "Canned tuna in water", category: "PROTEIN", dietTypes: FISH, allergens: ["FISH"] },
    { id: id(4), name: "Salmon fillet", category: "PROTEIN", dietTypes: FISH, allergens: ["FISH"] },
    { id: id(5), name: "Frozen shrimp", category: "PROTEIN", dietTypes: FISH, allergens: ["SHELLFISH"] },
    { id: id(6), name: "Eggs", category: "PROTEIN", dietTypes: VEGETARIAN, allergens: ["EGGS"] },
    { id: id(7), name: "Firm tofu", category: "PROTEIN", dietTypes: VEGAN, allergens: ["SOY"] },
    { id: id(8), name: "Red lentils (dry)", category: "PROTEIN", dietTypes: VEGAN, allergens: [] },
    { id: id(9), name: "Canned chickpeas", category: "PROTEIN", dietTypes: VEGAN, allergens: [] },
    { id: id(10), name: "Cottage cheese 5%", category: "DAIRY", dietTypes: VEGETARIAN, allergens: ["MILK"] },
    { id: id(11), name: "Greek yogurt 0%", category: "DAIRY", dietTypes: VEGETARIAN, allergens: ["MILK"] },
    { id: id(12), name: "White rice (dry)", category: "CARBOHYDRATE", dietTypes: VEGAN, allergens: [] },
    { id: id(13), name: "Pasta (dry)", category: "CARBOHYDRATE", dietTypes: VEGAN, allergens: ["GLUTEN"] },
    { id: id(14), name: "Rolled oats", category: "CARBOHYDRATE", dietTypes: VEGAN, allergens: ["GLUTEN"] },
    { id: id(15), name: "Whole wheat bread", category: "CARBOHYDRATE", dietTypes: VEGAN, allergens: ["GLUTEN"] },
    { id: id(16), name: "Potatoes", category: "CARBOHYDRATE", dietTypes: VEGAN, allergens: [] },
    { id: id(17), name: "Olive oil", category: "FAT", dietTypes: VEGAN, allergens: [] },
    { id: id(18), name: "Peanut butter", category: "FAT", dietTypes: VEGAN, allergens: ["PEANUTS"] },
    { id: id(19), name: "Raw tahini", category: "FAT", dietTypes: VEGAN, allergens: ["SESAME"] },
    { id: id(20), name: "Almonds", category: "FAT", dietTypes: VEGAN, allergens: ["TREE_NUTS"] },
    { id: id(21), name: "Banana", category: "FRUIT_VEGETABLE", dietTypes: VEGAN, allergens: [] },
    { id: id(22), name: "Tomatoes", category: "FRUIT_VEGETABLE", dietTypes: VEGAN, allergens: [] },
    { id: id(23), name: "Hummus", category: "OTHER", dietTypes: VEGAN, allergens: ["SESAME"] },
];
