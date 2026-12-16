import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** "highlight" is the solid green card for what matters now; use it once per page. */
type DashboardCardTone = "default" | "highlight";

const TONE_CLASS_NAMES: Record<DashboardCardTone, { card: string; meta: string; icon: string }> = {
    default: { card: "bg-surface", meta: "text-muted-foreground", icon: "text-primary" },
    highlight: {
        card: "bg-linear-to-br from-primary to-primary-strong text-primary-foreground",
        meta: "text-primary-foreground/80",
        icon: "text-primary-foreground",
    },
};

type DashboardCardProps = {
    title: string;
    /** Shown before the title. */
    icon?: LucideIcon;
    /** Short text at the right of the title, such as a total. */
    meta?: ReactNode;
    tone?: DashboardCardTone;
    className?: string;
    children: ReactNode;
};

export function DashboardCard({ title, icon: Icon, meta, tone = "default", className = "", children }: DashboardCardProps) {
    const toneClassNames = TONE_CLASS_NAMES[tone];

    return (
        <section className={`rounded-2xl p-5 shadow-card sm:p-6 ${toneClassNames.card} ${className}`}>
            <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                    {Icon && <Icon aria-hidden="true" size={22} strokeWidth={1.75} className={`shrink-0 ${toneClassNames.icon}`} />}
                    {title}
                </h2>
                {meta && <p className={`text-sm ${toneClassNames.meta}`}>{meta}</p>}
            </header>
            {children}
        </section>
    );
}
