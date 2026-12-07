import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Navbar } from "../components/Navbar/Navbar";
import { LoadingPage } from "../../pages/LoadingPage/LoadingPage";

export function MainLayout() {
    return (
        <>
            <Navbar />
            <main id="main-content" className="mx-auto max-w-8xl px-4 py-8 sm:px-8 lg:px-12">
                {/* Full-screen overlay while lazy-loaded pages load; the navbar shows through the translucent scrim. */}
                <Suspense fallback={<LoadingPage />}>
                    <Outlet />
                </Suspense>
            </main>
        </>
    )
}
