const SESSION_HINT_KEY = "mealplanner.hasSession";

// A flag, not a secret: it only tells the app a refresh cookie probably exists, so visitors
// who never signed in don't send a refresh request that is bound to fail.
export const sessionHintStore = {
    exists: (): boolean => localStorage.getItem(SESSION_HINT_KEY) !== null,
    set: (): void => localStorage.setItem(SESSION_HINT_KEY, "1"),
    clear: (): void => localStorage.removeItem(SESSION_HINT_KEY),
};
