import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Navbar } from "../components/Navbar/Navbar";
import { BottomNav } from "../components/BottomNav/BottomNav";
import { Footer } from "../components/Footer/Footer";
import { PageSkeleton } from "../../shared/ui/Skeleton/PageSkeleton";

export function MainLayout() {
    return (
        // Column layout so the footer stays at the bottom even when a page is short.
        // The bottom padding matches BottomNav's height, so the bar never covers the end of the page.
        <div className="flex min-h-screen flex-col pb-16 lg:pb-0">
            <Navbar />
            <main id="main-content" className="mx-auto w-full max-w-8xl flex-1 px-4 py-8 sm:px-8 lg:px-12">
                {/* While a lazy-loaded page's code downloads, a skeleton fills the page area; the navbar stays. */}
                <Suspense fallback={<PageSkeleton label="Loading the page…" />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
            <BottomNav />
        </div>
    );
}
