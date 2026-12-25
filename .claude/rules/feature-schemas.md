# Feature schema files (Zod validation)

Every API feature has one schema file for its Zod validation, next to its controller and service:

```
mealplanner-api/src/modules/<feature>/<feature>.schemas.ts
```

Examples: `src/modules/users/users.schemas.ts`, `src/modules/auth/auth.schemas.ts`, `src/modules/planner-settings/planner-settings.schemas.ts`. Environment variables are the exception: `src/config/env.schemas.ts`.

## What goes in it

- The schemas the feature's controller validates with: request bodies, query parameters, and route parameters (for example `userIdParamSchema = z.object({ id: z.uuid() })`).
- Contract schemas come from `@mealplanner/shared` (see `shared-types.md`). Import them here and re-export or compose them (`.extend`, `.pick`, `.partial`). Never copy a shared schema by hand.
- API-only schemas that the web app never uses (route params, server-only inputs, environment variables) are defined here directly.
- Types inferred with `z.infer`, next to their schema. Never a separate interface that repeats a schema.

## How it is used

- Controllers validate every body, query and param through `ZodValidationPipe` with a schema from this file, before calling the service.
- Services receive the already-validated, inferred types. They do not re-parse input, but still enforce business rules (see `backend.md`).
- A schema both apps need moves to `packages/shared/src/<feature>/<feature>.schemas.ts` and this file imports it from there.

## What does not go in it

- Prisma types, response mapping, or business rules.
- Repository data types (`<feature>.types.ts` holds those, such as `CreateMealPlanData`).
