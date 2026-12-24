import { BanIcon, HeartIcon } from "lucide-react";
import { Link } from "react-router-dom";

export type MyFoodsTab = "favorites" | "avoided";

const TABS = [
    { tab: "favorites", label: "Favorite foods", icon: HeartIcon, iconClassName: "fill-primary text-primary" },
    { tab: "avoided", label: "Avoided foods", icon: BanIcon, iconClassName: "text-danger" },
] as const;

type MyFoodsTabsProps = {
    activeTab: MyFoodsTab;
    foodCounts: Record<MyFoodsTab, number>;
};

/** Links, not buttons: the open tab is in the URL, so a refresh or the back button keeps it. */
export function MyFoodsTabs({ activeTab, foodCounts }: MyFoodsTabsProps) {
    return (
        <nav aria-label="My foods" className="border-b border-divider">
            <ul className="flex gap-6 sm:gap-8">
                {TABS.map(({ tab, label, icon: Icon, iconClassName }) => {
                    const isActive = tab === activeTab;

                    return (
                        <li key={tab}>
                            <Link
                                to={`?tab=${tab}`}
                                aria-current={isActive ? "page" : undefined}
                                className={`-mb-px flex min-h-12 items-center gap-2 border-b-3 font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none ${isActive ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                            >
                                <Icon aria-hidden="true" size={20} strokeWidth={1.75} className={`shrink-0 ${iconClassName}`} />
                                {label}
                                <span className="text-sm font-medium text-muted-foreground">{foodCounts[tab]}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
