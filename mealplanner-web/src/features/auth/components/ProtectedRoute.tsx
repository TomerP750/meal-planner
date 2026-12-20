import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Location } from "react-router-dom";
import { MainLayoutSkeleton } from "../../../layouts/MainLayout/MainLayoutSkeleton";
import { useAuth } from "../context/AuthContext";

const SIGN_IN_PATH = "/auth/sign-in";

/** Router state passed to the sign-in page: where to go back to after signing in. */
export type SignInRedirectState = {
    from?: Location;
};

/**
 * Layout route for pages that need a signed-in user. Waits while the session is restored
 * from the refresh cookie, then renders the child routes, or sends a signed-out visitor to
 * sign-in with the page they asked for, so sign-in can bring them back.
 */
export function ProtectedRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <MainLayoutSkeleton />;
    }

    if (!user) {
        const redirectState: SignInRedirectState = { from: location };
        return <Navigate to={SIGN_IN_PATH} replace state={redirectState} />;
    }

    return <Outlet />;
}
