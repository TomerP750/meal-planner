import { Navigate, Route, Routes } from "react-router-dom";
import AccountStep from "../account/AccountStep";
import BodyStep from "../body/BodyStep";
import GoalStep from "../goal/GoalStep";
import EatingStyleStep from "../eating-style/EatingStyleStep";
import FoodsStep from "../foods/FoodsStep";
import BudgetStep from "../budget/BudgetStep";

// Onboarding steps, routed under /planner/*, in wizard order.
export default function PlannerPage() {
    return (
        <Routes>
            <Route index element={<Navigate to="account" replace />} />
            <Route path="account" element={<AccountStep />} />
            <Route path="body" element={<BodyStep />} />
            <Route path="goal" element={<GoalStep />} />
            <Route path="eating-style" element={<EatingStyleStep />} />
            <Route path="foods" element={<FoodsStep />} />
            <Route path="budget" element={<BudgetStep />} />
        </Routes>
    );
}
