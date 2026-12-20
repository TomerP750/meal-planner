import { Navigate, Outlet, useLocation } from "react-router-dom";
import { GuestPageSkeleton } from "../../../layouts/GuestPageSkeleton/GuestPageSkeleton";
import { useAuth } from "../context/AuthContext";
import type { SignInRedirectState } from "./ProtectedRoute";

const DEFAULT_PAGE_FOR_SIGNED_IN_USER = "/dashboard";

/**
 * Layout route for pages meant for signed-out visitors (landing, sign-in, sign-up).
 * A signed-in user is sent into the app: to the page ProtectedRoute stopped them at,
 * or to the dashboard. This is also what moves the user on right after signing in or up.
 */
export function GuestRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <GuestPageSkeleton />;
    }

    if (user) {
        const redirectState = location.state as SignInRedirectState | null;
        return <Navigate to={redirectState?.from ?? DEFAULT_PAGE_FOR_SIGNED_IN_USER} replace />;
    }

    return <Outlet />;
}
