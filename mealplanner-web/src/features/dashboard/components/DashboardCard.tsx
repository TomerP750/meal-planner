import type { ReactNode } from "react";

type DashboardCardProps = {
    title: string;
    /** Short text at the right of the title, such as a total. */
    meta?: ReactNode;
    className?: string;
    children: ReactNode;
};

export function DashboardCard({ title, meta, className = "", children }: DashboardCardProps) {
    return (
        <section className={`rounded-2xl bg-surface p-5 shadow-card sm:p-6 ${className}`}>
            <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold">{title}</h2>
                {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
            </header>
            {children}
        </section>
    );
}
