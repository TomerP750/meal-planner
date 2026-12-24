import { SettingsIcon } from "lucide-react";
import { useLocation } from "react-router-dom";
import { navLinks, type NavLinkItem } from "../Navbar/navLinks";

const SETTINGS_PATH_PREFIX = "/settings/";

type BottomNavItem = NavLinkItem & { isActive: boolean };

/** The links shown in the bottom bar and the account screen: the navbar's links, then Settings. */
export function useBottomNavItems(): BottomNavItem[] {
    const { pathname } = useLocation();

    const mainItems = navLinks.map((link) => ({ ...link, isActive: pathname === link.to }));
    // Planner is a settings page with its own item, so Settings is active only on the other settings pages.
    const isSettingsActive = pathname.startsWith(SETTINGS_PATH_PREFIX) && !mainItems.some(({ isActive }) => isActive);

    return [...mainItems, { to: "/settings/account", label: "Settings", icon: SettingsIcon, isActive: isSettingsActive }];
}
