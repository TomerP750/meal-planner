import axios, { type InternalAxiosRequestConfig } from "axios";
import { baseUrl } from "../../../shared/utils/baseUrl";
import { accessTokenStore } from "../utils/accessTokenStore";
import { endSession } from "../utils/endSession";
import authService from "./authService";

const UNAUTHORIZED_STATUS = 401;
const AUTH_ROUTES_URL = `${baseUrl}/auth/`;

type RetryableRequestConfig = InternalAxiosRequestConfig & { isRetry?: boolean };

let ongoingRefresh: Promise<void> | null = null;

async function refreshAccessToken(): Promise<void> {
    try {
        const { accessToken } = await authService.refresh();
        accessTokenStore.set(accessToken);
    } catch (error) {
        if (isUnauthorized(error)) endSession();
        throw error;
    }
}

// One refresh for all requests that fail together: a refresh token used twice ends the session.
function refreshAccessTokenOnce(): Promise<void> {
    ongoingRefresh ??= refreshAccessToken().finally(() => {
        ongoingRefresh = null;
    });
    return ongoingRefresh;
}

function isUnauthorized(error: unknown): boolean {
    return axios.isAxiosError(error) && error.response?.status === UNAUTHORIZED_STATUS;
}

function canRetryAfterRefresh(request: RetryableRequestConfig): boolean {
    const url = request.url ?? "";
    const isProtectedApiRequest = url.startsWith(baseUrl) && !url.startsWith(AUTH_ROUTES_URL);
    return isProtectedApiRequest && !request.isRetry && accessTokenStore.get() !== null;
}

/** When the access token has expired (401), gets a new one and sends the failed request again, once. */
export function installSessionRefreshInterceptor(): void {
    axios.interceptors.response.use(undefined, async (error: unknown) => {
        if (!axios.isAxiosError(error) || !error.config || !isUnauthorized(error)) throw error;

        const request: RetryableRequestConfig = error.config;
        if (!canRetryAfterRefresh(request)) throw error;

        await refreshAccessTokenOnce();
        const retryRequest: RetryableRequestConfig = { ...request, isRetry: true };
        return axios.request(retryRequest);
    });
}
