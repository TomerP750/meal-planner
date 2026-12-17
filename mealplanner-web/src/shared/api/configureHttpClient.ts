import axios from "axios";

/**
 * Sets up the global axios client once, before the app renders.
 * Every request sends cookies: the refresh token is an httpOnly cookie on the API's origin.
 * The cookie's path is /api/auth, so the browser still attaches it only to auth routes.
 */
export function configureHttpClient(): void {
    axios.interceptors.request.use((config) => {
        config.withCredentials = true;
        return config;
    });
}
