import { useEffect, useState } from "react";

export type CopyStatus = "idle" | "copied" | "failed";

const STATUS_RESET_DELAY_MS = 2000;

/** Copies text to the clipboard and reports the result for a short while, then returns to "idle". */
export function useCopyToClipboard() {
    const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");

    useEffect(() => {
        if (copyStatus === "idle") {
            return;
        }
        const resetTimeoutId = window.setTimeout(() => setCopyStatus("idle"), STATUS_RESET_DELAY_MS);
        return () => window.clearTimeout(resetTimeoutId);
    }, [copyStatus]);

    async function copyText(text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setCopyStatus("copied");
        } catch {
            // Clipboard access can be refused (permissions, insecure context); the button shows it failed.
            setCopyStatus("failed");
        }
    }

    return { copyStatus, copyText };
}
