import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Navbar } from "../components/Navbar/Navbar";
import { Footer } from "../components/Footer/Footer";
import { ChatButton } from "../components/ChatButton/ChatButton";
import { LoadingPage } from "../../pages/LoadingPage/LoadingPage";

export function MainLayout() {
    return (
        // Column layout so the footer stays at the bottom even when a page is short.
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <main id="main-content" className="mx-auto w-full max-w-8xl flex-1 px-4 py-8 sm:px-8 lg:px-12">
                {/* Full-screen overlay while lazy-loaded pages load; the navbar shows through the translucent scrim. */}
                <Suspense fallback={<LoadingPage />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
            <ChatButton />
        </div>
    );
}
