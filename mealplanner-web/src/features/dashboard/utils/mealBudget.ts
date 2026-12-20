import type { DashboardMealItem } from "../types/dashboard";

const FULL_PERCENT = 100;

/** What share of `wholeInShekels` the part is, as a whole percent from 0 to 100; 0 when the whole is 0. */
export function calculateSharePercent(partInShekels: number, wholeInShekels: number): number {
    if (wholeInShekels <= 0) return 0;
    return Math.min(FULL_PERCENT, Math.round((partInShekels / wholeInShekels) * FULL_PERCENT));
}

/** The meal's items from the most expensive to the cheapest, without changing the original list. */
export function sortItemsByCostDescending(items: DashboardMealItem[]): DashboardMealItem[] {
    return [...items].sort((first, second) => second.costInShekels - first.costInShekels);
}
