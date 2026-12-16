import { MessageCircle } from "lucide-react";

// Visual preview only: the assistant isn't in the PRD and the button opens nothing yet.
export function ChatButton() {
    return (
        <button
            type="button"
            aria-label="Assistant (coming soon)"
            title="Assistant coming soon"
            className="fixed right-6 bottom-6 z-40 inline-flex size-14 items-center justify-center rounded-full bg-linear-to-br from-primary to-primary-strong text-primary-foreground shadow-card ring-2 ring-white/70 transition duration-200 hover:scale-105 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
        >
            <MessageCircle aria-hidden="true" size={26} strokeWidth={1.75} />
        </button>
    );
}
