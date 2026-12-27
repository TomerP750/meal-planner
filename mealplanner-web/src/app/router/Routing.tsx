import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { NotFoundPage } from "../../pages/NotFoundPage/NotFoundPage";
import { GuestPageSkeleton } from "../../layouts/GuestPageSkeleton/GuestPageSkeleton";
import { InformationLayout } from "../../layouts/InformationLayout/InformationLayout";
import { MainLayout } from "../../layouts/MainLayout/MainLayout";
import { PRIVACY_POLICY_PATH, TERMS_OF_USE_PATH } from "../../pages/legal/legalDetails";
import { SettingsLayout } from "../../features/settings/SettingsLayout";
import { AuthLayout } from "../../features/auth/pages/AuthLayout";
import { ProtectedRoute } from "../../features/auth/components/ProtectedRoute";
import { GuestRoute } from "../../features/auth/components/GuestRoute";
// Loads with the app, not lazily: a suspending step would unmount PlannerWizardPage and reset its form.
import { OnboardingStepRoute } from "../../features/planner/components/OnboardingStepRoute";

const DashboardPage = lazy(() => import("../../features/dashboard/pages/DashboardPage"));
const PlannerWizardPage = lazy(() => import("../../features/planner/wizard/PlannerWizardPage"));
const PlannerSettingsPage = lazy(() => import("../../features/settings/planner/PlannerSettingsPage"));
const BodyMeasurementsSettingsPage = lazy(() => import("../../features/settings/body/BodyMeasurementsSettingsPage"));
const AccountSettingsPage = lazy(() => import("../../features/settings/account/AccountSettingsPage"));
const SecuritySettingsPage = lazy(() => import("../../features/settings/security/SecuritySettingsPage"));
const MyFoodsPage = lazy(() => import("../../features/my-foods/pages/MyFoodsPage"));
const RecipesPage =lazy(() => import("../../features/recipes/pages/RecipesPage"));
const GroceryListPage = lazy(() => import("../../features/grocery-list/pages/GroceryListPage"));
const SigninPage = lazy(() => import("../../features/auth/pages/SigninPage"));
const LandingPage = lazy(() => import("../../pages/LandingPage/LandingPage"));
const PrivacyPolicyPage = lazy(() => import("../../pages/legal/PrivacyPolicyPage"));
const TermsOfUsePage = lazy(() => import("../../pages/legal/TermsOfUsePage"));

// Loading fallbacks live in each layout (MainLayout, AuthLayout) so the surrounding UI stays visible.
export function Routing() {
    return (
        <Routes>
            {/* Routes with the navbar, for signed-in users only */}
            <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/settings" element={<SettingsLayout />}>
                        <Route index element={<Navigate to="planner" replace />} />
                        <Route path="planner" element={<PlannerSettingsPage />} />
                        <Route path="body" element={<BodyMeasurementsSettingsPage />} />
                        <Route path="account" element={<AccountSettingsPage />} />
                        <Route path="security" element={<SecuritySettingsPage />} />
                    </Route>
                    <Route path="/my-foods" element={<MyFoodsPage />} />
                    <Route path="/recipes"element={<RecipesPage />} />
                    <Route path="/grocery-list" element={<GroceryListPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Route>

            {/* Routes for everyone, signed in or not */}
            <Route element={<InformationLayout />}>
                <Route path={PRIVACY_POLICY_PATH} element={<PrivacyPolicyPage />} />
                <Route path={TERMS_OF_USE_PATH} element={<TermsOfUsePage />} />
            </Route>

            {/* Routes without the navbar, for signed-out visitors only (signed-in users go to the app) */}
            <Route element={<GuestRoute />}>
                <Route
                    path="/"
                    element={
                        <Suspense fallback={<GuestPageSkeleton />}>
                            <LandingPage />
                        </Suspense>
                    }
                />
                <Route path="/auth" element={<AuthLayout />}>
                    <Route path="sign-in" element={<SigninPage />} />
                    {/* Sign-up wizard: PlannerWizardPage holds the form; :step is a path from ONBOARDING_STEPS, rendered in its Outlet. */}
                    <Route path="sign-up" element={<PlannerWizardPage />}>
                        <Route path=":step" element={<OnboardingStepRoute />} />
                    </Route>
                </Route>
            </Route>
        </Routes>
    );
}
