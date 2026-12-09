const apiBaseUrl: string | undefined = import.meta.env.VITE_API_BASE_URL;

if (!apiBaseUrl) {
    throw new Error("VITE_API_BASE_URL is not set in mealplanner-web/.env");
}

export const baseUrl = apiBaseUrl.replace(/\/+$/, "");
