import axios from "axios";
import { baseUrl } from "../../../shared/utils/baseUrl";
import { accessTokenStore } from "../utils/accessTokenStore";

/**
 * Adds `Authorization: Bearer <access token>` to every request to the API while signed in.
 * Requests to any other host never get the token.
 */
export function installAuthHeaderInterceptor(): void {
    axios.interceptors.request.use((config) => {
        const accessToken = accessTokenStore.get();
        const isApiRequest = config.url?.startsWith(baseUrl) ?? false;
        if (accessToken && isApiRequest) {
            config.headers.set("Authorization", `Bearer ${accessToken}`);
        }
        return config;
    });
}
