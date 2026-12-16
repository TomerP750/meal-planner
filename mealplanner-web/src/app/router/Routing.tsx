import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { NotFoundPage } from "../../pages/NotFoundPage/NotFoundPage";
import { MainLayout } from "../../layouts/MainLayout/MainLayout";
import { AuthLayout } from "../../features/auth/pages/AuthLayout";
// Loads with the app, not lazily: a suspending step would unmount PlannerPage and reset its form.
import { OnboardingStepRoute } from "../../features/planner/components/OnboardingStepRoute";

const DashboardPage = lazy(() => import("../../features/dashboard/pages/DashboardPage"));
const PlannerPage = lazy(() => import("../../features/planner/pages/PlannerPage"));
const PlannerSettingsPage = lazy(() => import("../../features/planner/pages/PlannerSettingsPage"));
const RecipesPage = lazy(() => import("../../features/recipes/pages/RecipesPage"));
const GroceryListPage = lazy(() => import("../../features/grocery-list/pages/GroceryListPage"));
const SigninPage = lazy(() => import("../../features/auth/pages/SigninPage"));

// Loading fallbacks live in each layout (MainLayout, AuthLayout) so the surrounding UI stays visible.
export function Routing() {
    return (
        <Routes>
            {/* Routes with the navbar */}
            <Route element={<MainLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/settings/planner" element={<PlannerSettingsPage />} />
                <Route path="/recipes" element={<RecipesPage />} />
                <Route path="/grocery-list" element={<GroceryListPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Routes without the navbar */}
            <Route path="/auth" element={<AuthLayout />}>
                <Route path="sign-in" element={<SigninPage />} />
                {/* Sign-up wizard: PlannerPage holds the form; :step is a path from ONBOARDING_STEPS, rendered in its Outlet. */}
                <Route path="sign-up" element={<PlannerPage />}>
                    <Route path=":step" element={<OnboardingStepRoute />} />
                </Route>
            </Route>
        </Routes>
    );
}
