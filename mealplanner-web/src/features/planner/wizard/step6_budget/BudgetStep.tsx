import { AutoGenerateToggle } from "../../shared/components/AutoGenerateToggle";
import { WeeklyBudgetField } from "../../shared/components/WeeklyBudgetField";

export default function BudgetStep() {
    return (
        <div className="flex flex-col gap-8">
            <WeeklyBudgetField />
            <div className="border-t border-divider pt-6">
                <AutoGenerateToggle />
            </div>
        </div>
    );
}
