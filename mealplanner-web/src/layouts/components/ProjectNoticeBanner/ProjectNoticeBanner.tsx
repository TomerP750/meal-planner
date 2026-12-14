import { useState } from "react";
import { InfoIcon, XIcon } from "lucide-react";

const HAS_CLOSED_BANNER_KEY = "hasClosedBanner";

function hasClosedBanner() {
    return sessionStorage.getItem(HAS_CLOSED_BANNER_KEY) === "true";
}

function rememberBannerClosed() {
    sessionStorage.setItem(HAS_CLOSED_BANNER_KEY, "true");
}

/*
 * The dismissal lives in sessionStorage: it survives reloads in this tab, and the notice shows again in a new session.
 */
export function ProjectNoticeBanner() {
    const [isDismissed, setIsDismissed] = useState(hasClosedBanner);

    if (isDismissed) {
        return null;
    }

    function dismiss() {
        rememberBannerClosed();
        setIsDismissed(true);
    }

    return (
        <aside
            role="status"
            aria-label="Project notice"
            className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground shadow-card sm:px-8"
        >
            <InfoIcon aria-hidden="true" className="shrink-0" size={20} />
            <p className="flex-1 text-sm font-semibold">For project purposes only.</p>
            <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss project notice"
                className="shrink-0 rounded-lg p-1 transition hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground motion-reduce:transition-none"
            >
                <XIcon aria-hidden="true" size={18} />
            </button>
        </aside>
    );
}
