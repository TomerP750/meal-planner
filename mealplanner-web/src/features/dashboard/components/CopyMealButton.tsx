import type { DashboardMeal } from "../types/dashboard";
import { buildMealCopyText } from "../utils/mealText";
import { CopyTextButton } from "./CopyTextButton";

type CopyMealButtonProps = {
    meal: DashboardMeal;
    mealTimeLabel: string;
};

export function CopyMealButton({ meal, mealTimeLabel }: CopyMealButtonProps) {
    return (
        <CopyTextButton
            getText={() => buildMealCopyText(meal)}
            accessibleLabel={`Copy ${mealTimeLabel.toLowerCase()} as text`}
            copiedAnnouncement="Meal copied"
        />
    );
}
