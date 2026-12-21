import axios from "axios";

const TOO_MANY_REQUESTS_STATUS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

const RATE_LIMITED_MESSAGE = "You've used this twice in the last hour. Try again later.";
const GENERATOR_UNAVAILABLE_MESSAGE = "The meal generator is unavailable right now. Try again in a few minutes.";
const UNKNOWN_ERROR_MESSAGE = "Something went wrong. Check your connection and try again.";

function readServerMessage(data: unknown): string | undefined {
    if (typeof data !== "object" || data === null || !("message" in data)) return undefined;
    return typeof data.message === "string" ? data.message : undefined;
}

/**
 * Turns a failed generate, regenerate or swap request into a message for the user.
 * Client errors (over budget, week already planned, meal already eaten) use the API's own
 * message, which is written for users; rate limits and server failures get a fixed one.
 */
export function getMealPlanErrorMessage(error: unknown): string {
    if (!axios.isAxiosError(error) || !error.response) return UNKNOWN_ERROR_MESSAGE;

    const { status, data } = error.response;
    if (status === TOO_MANY_REQUESTS_STATUS) return RATE_LIMITED_MESSAGE;
    if (status >= FIRST_SERVER_ERROR_STATUS) return GENERATOR_UNAVAILABLE_MESSAGE;
    return readServerMessage(data) ?? UNKNOWN_ERROR_MESSAGE;
}
