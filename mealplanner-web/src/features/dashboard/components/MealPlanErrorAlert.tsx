import { getMealPlanErrorMessage } from "../utils/mealPlanErrorMessage";

type MealPlanErrorAlertProps = {
    error: unknown;
};

/** Why a generate, regenerate or swap request failed, in words the user can act on. */
export function MealPlanErrorAlert({ error }: MealPlanErrorAlertProps) {
    return (
        <p role="alert" className="rounded-xl bg-danger-surface px-4 py-3 text-sm font-medium text-danger">
            {getMealPlanErrorMessage(error)}
        </p>
    );
}
