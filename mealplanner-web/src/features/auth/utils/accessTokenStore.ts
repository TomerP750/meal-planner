// Kept in memory only, never in localStorage, so a script injected into the page can't read
// it from storage. A page reload loses it; the refresh cookie gets a new one.
let accessToken: string | null = null;

export const accessTokenStore = {
    get: (): string | null => accessToken,
    set: (token: string): void => {
        accessToken = token;
    },
    remove: (): void => {
        accessToken = null;
    },
};
