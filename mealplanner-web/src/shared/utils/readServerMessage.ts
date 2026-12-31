/** The `message` of an API error body, or undefined when it has none. */
export function readServerMessage(data: unknown): string | undefined {
    if (typeof data !== "object" || data === null || !("message" in data)) return undefined;
    return typeof data.message === "string" ? data.message : undefined;
}
