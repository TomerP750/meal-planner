# Shared types between API and web

## Where it lives

- The API contract shared by `mealplanner-api` (NestJS) and `mealplanner-web` (React) lives in one package: `packages/shared`, named `@mealplanner/shared`.
- It is an npm workspace (root `package.json`), linked into both apps as a dependency. Install from the repo root only; there are no per-app lockfiles.
- The web app reads its TypeScript source through the `"source"` export condition (`customConditions` in `tsconfig.app.json`, `resolve.conditions` in `vite.config.ts`). The API uses the compiled `dist/`, which must be rebuilt after shared changes (`npm run build -w @mealplanner/shared`, or `npm run dev -w @mealplanner/shared` to watch). That build is pre-approved in `allowed-commands.md`; the watch mode and any install still need explicit permission per `CLAUDE.md`.
- Do not duplicate contract types by hand in both apps; put them here.
- `mealplanner-web/src/shared/types/` remains for types used only by the web app. Anything both apps need goes to `@mealplanner/shared`.

## What goes in it

- Zod schemas for request bodies, query parameters, and route parameters, organized by feature: `src/<feature>/<feature>.schemas.ts` (for example `onboarding`, `foods`, `budget`, `planner`).
- Types inferred from those schemas with `z.infer`. Never write a separate interface that repeats a schema.
- Types for what the API returns, named `<Name>Dto` like the request types (`UserDto`, `MealPlanDto`), never `<Name>Response`. Defined as Zod schemas or plain types. The API has no second type for the same thing: repositories return Prisma rows, and services map them to the shared DTO. Once a feature has both requests and several responses, split it into `<feature>.schemas.ts` (requests) and `<feature>.responses.ts` (responses), both exported from `index.ts`. Don't split smaller files just for this.
- Enums both sides use (`GoalType`, `DietType`, `MealTime`, ...) as `z.enum([...])` with an inferred type.
- Shared limits and constants that both sides validate, such as meals per day (3–6) and planner tolerances.
- Pure, side-effect-free helpers both sides need, such as `kcal = 4P + 4C + 9F`. The server remains the authority for every calculation that decides a plan, its cost, or its validity.

## What never goes in it

- Prisma types or the generated client (`src/generated/prisma`). They are server-only and include fields such as `passwordHash`. The web app must never import them, directly or through the shared package.
- NestJS, React, Express, or browser imports. The package depends only on `zod`.
- Configuration, environment variables, secrets, or anything a client must not see.

## Keeping it in sync

- The API validates with the shared schemas at the boundary (see `backend.md`). The web app uses the same schemas for form validation with React Hook Form.
- Shared enums mirror Prisma enums. In the API, add a type-level check that each shared enum and its Prisma counterpart have the same values, so drift fails type-checking.
- Map database records to response types in the API service layer. Never return a Prisma record directly.
- Serialize consistently: dates as ISO 8601 strings, and money (Prisma `Decimal`) as a decimal string so no precision is lost. Format for display only in the web app.
- When a contract changes, update the schema first, then both apps in the same change.
