import type { FoodCategory } from "@mealplanner/shared";
import { Utensils, type LucideIcon } from "lucide-react";
import { CARBS_DISPLAY, FAT_DISPLAY, PROTEIN_DISPLAY } from "./nutritionDisplay";

type FoodCategoryDisplay = {
    icon: LucideIcon;
    textClassName: string;
};

/** Each food category with the icon and color of its main macro. OTHER has no single one, so it gets a neutral icon. */
export const FOOD_CATEGORY_DISPLAY: Record<FoodCategory, FoodCategoryDisplay> = {
    PROTEIN: PROTEIN_DISPLAY,
    DAIRY: PROTEIN_DISPLAY,
    CARBOHYDRATE: CARBS_DISPLAY,
    FRUIT_VEGETABLE: CARBS_DISPLAY,
    FAT: FAT_DISPLAY,
    OTHER: { icon: Utensils, textClassName: "text-muted-foreground" },
};
