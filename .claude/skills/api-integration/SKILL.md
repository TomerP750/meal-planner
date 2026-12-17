---
name: api-integration
description: How to call the API from mealplanner-web — one service class per feature in features/<feature>/api/<feature>Service.ts, one async method per endpoint that returns `(await axios.<verb>(url, data)).data`, exported as a single default instance. Use whenever adding, moving or refactoring code in mealplanner-web that calls a mealplanner-api endpoint (axios calls, a new xService, wiring a form submit to the server).
---

# API integration: one service class per feature

Every HTTP call to `mealplanner-api` goes through a feature's service. Components, pages and hooks never call `axios` directly. The reference is `mealplanner-web/src/features/auth/api/authService.ts`.

## Where

- `mealplanner-web/src/features/<feature>/api/<feature>Service.ts` (camelCase file name, e.g. `authService.ts`, `foodsService.ts`, `plannerService.ts`).
- One service per feature. Add a method to the existing service instead of creating a second file for the same feature.

## Shape

- A class named `<Feature>Service` (PascalCase), **not exported**.
- One `async` method per endpoint, named for the action (`signUp`, `signIn`, `getFoods`, `updateFood`, `deleteFood`), not for the HTTP verb.
- Each method is one line: `` return (await axios.<verb>(`${baseUrl}/path`, ...)).data ``. The method returns the response body, never the axios response object.
- At the bottom: create one instance and `export default` it.

## Base URL

- Every URL starts with `baseUrl` from `mealplanner-web/src/shared/utils/baseUrl.ts`: `` `${baseUrl}/auth/sign-up` ``. Never hardcode `http://localhost:...` and never read `import.meta.env` in a service.
- `baseUrl` comes from `VITE_API_BASE_URL` in `mealplanner-web/.env` (e.g. `http://localhost:3000/api`) and already includes the `/api` prefix. The path after it is the controller route, starting with `/`: `@Controller('planner/foods')` → `` `${baseUrl}/planner/foods` ``. Do not add `/api` again.

## File order

1. Imports: `axios`, then `baseUrl`, then types (`import type`).
2. The class.
3. `const <feature>Service = new <Feature>Service();`
4. `export default <feature>Service;`

## Template

The type and endpoint names below are examples. Use the real names from `@mealplanner/shared` and the API controllers. If a contract type is missing, add it to the shared package first.

```ts
import axios from "axios"
import { baseUrl } from "../../../shared/utils/baseUrl";
import type { SignInDto, SignUpDto, AuthDto } from "@mealplanner/shared";


class AuthService {

    async signUp(data: SignUpDto): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/sign-up`, data)).data
    }

    async signIn(data: SignInDto): Promise<AuthDto> {
        return (await axios.post(`${baseUrl}/auth/sign-in`, data)).data
    }

}

const authService = new AuthService();
export default authService;
```

Verbs follow the same one-liner:

```ts
async getFoods(): Promise<FoodDto[]> {
    return (await axios.get(`${baseUrl}/planner/foods`)).data
}

async updateFood(id: string, data: UpdateFoodDto): Promise<FoodDto> {
    return (await axios.put(`${baseUrl}/planner/foods/${id}`, data)).data
}

async deleteFood(id: string): Promise<void> {
    await axios.delete(`${baseUrl}/planner/foods/${id}`)
}
```

## Types

- Request and response types come from `@mealplanner/shared` (see `.claude/rules/shared-types.md`). Do not write a web-only DTO that repeats a contract type.
- Type each parameter and the return value (`Promise<XDto>`; contract types are always `XDto`, never `XResponse`), so callers get the response type instead of `any`.
- Money arrives as a decimal string and dates as ISO strings. Keep them that way in the service; format only for display.

## Using a service

```ts
import authService from "../api/authService";

const onSubmit = async (values: SignUpRequest) => {
    const user = await authService.signUp(values);
    // ...
};
```

## Rules

- No `try/catch` inside the service. Let errors reach the caller, which decides what to show.
- No state, caching, or React in a service: it only sends the request and returns the body.
- No `fetch`, and no direct `axios` call outside a `*Service.ts` file.
- Path and query parameters go into the URL (`` `${baseUrl}/planner/foods/${id}` ``, `` axios.get(`${baseUrl}/planner/foods`, { params }) ``); the body is the second argument.
- Never put secrets or tokens in a URL or query string.
