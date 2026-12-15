const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How long one refresh token (and the cookie carrying it) lives.
 * Used for the library's refreshToken.ttl and the cookie's maxAge, so the two can't drift apart.
 */
export const REFRESH_TOKEN_LIFETIME_MS = 7 * DAY_MS;

/**
 * The longest one sign-in (a refresh-token family) can live, however often it refreshes.
 * Used for the library's refreshToken.absoluteTtl and for how long the Redis store keeps a
 * revoked flag, so the two can't drift apart.
 */
export const REFRESH_TOKEN_FAMILY_LIFETIME_MS = 90 * DAY_MS;
