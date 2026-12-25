import type { MealTime } from "@mealplanner/shared";
import { Apple, Coffee, Cookie, Moon, Salad, Soup, type LucideIcon } from "lucide-react";

export const MEAL_TIME_DISPLAY: Record<MealTime, { label: string; icon: LucideIcon }> = {
    BREAKFAST: { label: "Breakfast", icon: Coffee },
    MID_MORNING: { label: "Mid-morning", icon: Apple },
    LUNCH: { label: "Lunch", icon: Salad },
    AFTERNOON: { label: "Afternoon", icon: Cookie },
    DINNER: { label: "Dinner", icon: Soup },
    EVENING: { label: "Evening", icon: Moon },
    SNACK: { label: "Snack", icon: Apple },
};
