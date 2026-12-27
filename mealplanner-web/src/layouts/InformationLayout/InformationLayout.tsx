import { Suspense } from "react";
import { Link, Outlet } from "react-router-dom";
import { AuthLogo } from "../../features/auth/components/AuthLogo";
import { useAuth } from "../../features/auth/context/AuthContext";
import { PageSkeleton } from "../../shared/ui/Skeleton/PageSkeleton";
import { Footer } from "../components/Footer/Footer";
import { GuestPageSkeleton } from "../GuestPageSkeleton/GuestPageSkeleton";
import { MainLayout } from "../MainLayout/MainLayout";

/** Pages open to everyone, such as the privacy policy: signed-in users keep the app's navigation, visitors get a simple header. */
export function InformationLayout() {
    const { user, isLoading } = useAuth();

    if (isLoading) return <GuestPageSkeleton />;
    if (user) return <MainLayout />;

    return (
        <div className="flex min-h-screen flex-col">
            <header className="mx-auto flex w-full max-w-8xl items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-6 lg:px-12">
                <AuthLogo />
                <Link
                    to="/auth/sign-in"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-divider bg-surface px-6 text-base font-medium tracking-wide text-foreground transition-colors duration-150 hover:bg-accent hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                    Sign in
                </Link>
            </header>
            <main id="main-content" className="mx-auto w-full max-w-8xl flex-1 px-4 py-8 sm:px-8 lg:px-12">
                <Suspense fallback={<PageSkeleton label="Loading the page…" />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
        </div>
    );
}
