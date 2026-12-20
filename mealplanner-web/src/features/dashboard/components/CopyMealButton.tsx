import type { DashboardMeal } from "../types/dashboard";
import { buildMealCopyText } from "../utils/mealText";
import { CopyTextButton } from "./CopyTextButton";

type CopyMealButtonProps = {
    meal: DashboardMeal;
    slotLabel: string;
};

export function CopyMealButton({ meal, slotLabel }: CopyMealButtonProps) {
    return (
        <CopyTextButton
            getText={() => buildMealCopyText(meal)}
            accessibleLabel={`Copy ${slotLabel.toLowerCase()} as text`}
            copiedAnnouncement="Meal copied"
        />
    );
}
