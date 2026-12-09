import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { HomePage } from "../../pages/HomePage/HomePage";
import { NotFoundPage } from "../../pages/NotFoundPage/NotFoundPage";
import { MainLayout } from "../../layouts/MainLayout/MainLayout";
import { AuthLayout } from "../../features/auth/pages/AuthLayout";
// Wizard steps load with the app, not lazily: a suspending step would unmount PlannerPage and reset its form.
import AccountStep from "../../features/planner/step1_account/AccountStep";
import BodyStep from "../../features/planner/step2_body/BodyStep";
import GoalStep from "../../features/planner/step3_goal/GoalStep";
import EatingStyleStep from "../../features/planner/step4_eating_style/EatingStyleStep";
import FoodsStep from "../../features/planner/step5_foods/FoodsStep";
import BudgetStep from "../../features/planner/step6_budget/BudgetStep";

const PlannerPage = lazy(() => import("../../features/planner/pages/PlannerPage"));
const RecipesPage = lazy(() => import("../../features/recipes/pages/RecipesPage"));
const GroceryListPage = lazy(() => import("../../features/grocery-list/pages/GroceryListPage"));
const SigninPage = lazy(() => import("../../features/auth/pages/SigninPage"));

// Loading fallbacks live in each layout (MainLayout, AuthLayout) so the surrounding UI stays visible.
export function Routing() {
    return (
        <Routes>
            {/* Routes with the navbar */}
            <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/dashboard" element={<HomePage />} />
                <Route path="/recipes" element={<RecipesPage />} />
                <Route path="/grocery-list" element={<GroceryListPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Routes without the navbar */}
            <Route path="/auth" element={<AuthLayout />}>
                <Route path="sign-in" element={<SigninPage />} />
                {/* Sign-up wizard: PlannerPage holds the form, each step renders in its Outlet. Paths match ONBOARDING_STEPS. */}
                <Route path="sign-up" element={<PlannerPage />}>
                    <Route path="account" element={<AccountStep />} />
                    <Route path="body" element={<BodyStep />} />
                    <Route path="goal" element={<GoalStep />} />
                    <Route path="eating-style" element={<EatingStyleStep />} />
                    <Route path="foods" element={<FoodsStep />} />
                    <Route path="budget" element={<BudgetStep />} />
                </Route>
            </Route>
        </Routes>
    );
}
