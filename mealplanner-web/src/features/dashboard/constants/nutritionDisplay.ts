import { Droplet, Drumstick, Flame, Wheat, type LucideIcon } from "lucide-react";
import type { NutritionKey } from "../types/dashboard";

export type NutritionDisplay = {
    key: NutritionKey;
    label: string;
    unit: "kcal" | "g";
    icon: LucideIcon;
    textClassName: string;
};

// Full class names (not built from the key) so Tailwind can find them.
export const CALORIES_DISPLAY: NutritionDisplay = {
    key: "kcal",
    label: "Calories",
    unit: "kcal",
    icon: Flame,
    textClassName: "text-kcal",
};

export const PROTEIN_DISPLAY: NutritionDisplay = {
    key: "proteinG",
    label: "Protein",
    unit: "g",
    icon: Drumstick,
    textClassName: "text-protein",
};

export const CARBS_DISPLAY: NutritionDisplay = {
    key: "carbsG",
    label: "Carbs",
    unit: "g",
    icon: Wheat,
    textClassName: "text-carbs",
};

export const FAT_DISPLAY: NutritionDisplay = {
    key: "fatG",
    label: "Fat",
    unit: "g",
    icon: Droplet,
    textClassName: "text-fat",
};

export const MACRO_DISPLAYS: readonly NutritionDisplay[] = [PROTEIN_DISPLAY, CARBS_DISPLAY, FAT_DISPLAY];

export const NUTRITION_DISPLAYS: readonly NutritionDisplay[] = [CALORIES_DISPLAY, ...MACRO_DISPLAYS];
