import { CalendarDays, LayoutDashboard, Utensils, type LucideIcon } from "lucide-react";

export type NavLinkItem = {
    to: string;
    label: string;
    icon: LucideIcon;
};

export const navLinks: readonly NavLinkItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/settings/planner", label: "Planner", icon: CalendarDays },
    { to: "/my-foods", label: "My foods", icon: Utensils },
    // Postponed (PRD section 14): the pages are empty. Restore with the BookOpen and ClipboardList icon imports.
    // { to: "/recipes", label: "Recipes", icon: BookOpen },
    // { to: "/grocery-list", label: "Grocery List", icon: ClipboardList },
];
