---
paths:
  - "mealplanner-api/**/*"
---

# Backend rules

## Layers and structure

- Keep responsibilities separate: controllers handle HTTP requests and responses, services implement business logic, and repositories handle persistence and database queries.
- Keep controllers thin. Controllers call services; services call repositories when persistence is needed. Do not query the database directly from controllers or put business rules in repositories.
- Organize code by feature using NestJS modules and dependency injection. Keep HTTP-specific concerns out of reusable business logic.
- Add repositories where persistence is needed; do not introduce empty layers or abstractions without a concrete purpose.
- Folder layout of `mealplanner-api`:
  - `prisma/`: Prisma CLI only (schema files, migrations, seed). Never app code.
  - `src/config/`: environment validation and configuration.
  - `src/common/`: cross-cutting HTTP concerns with no feature knowledge (filters, throttling).
  - `src/infrastructure/`: modules wrapping external systems (`database/` for `PrismaService`, `redis/`), injected into features.
  - `src/modules/<feature>/`: one folder per feature (`auth`, `users`, `foods`, `body-measurements`, `planner-settings`, `meal-plans`). Feature-specific helpers, stores, guards and internal types stay inside their feature. See "Folders inside a feature".
  - `src/generated/prisma/`: generated Prisma client. Never edit by hand.

## Folders inside a feature

- Keep a small feature flat. When it grows, group files by what they do (`ai/`, `meal-feedback/`), not by type of code (no `helpers/`). The exceptions are `utils/`, for pure helpers such as `utils/calculations/`, and `mappers/`, once a feature has more than one mapper.
- `ai/` holds only what talks to the LLM: the service that calls it, prompts and answer schemas. The server's own math never goes there.
- Add a subfolder only when about 3 or more files belong together, and go at most two levels deep inside a feature. No `dto/` folders: DTOs live in the shared package, internal types in `<feature>.types.ts`.
- A file used by one part lives in that part. A file used by several parts moves up a level.
- Name the module, controller, service and repository after the feature (`FoodsRepository`), or after its subfolder (`planned-meals/` → `PlannedMealsRepository`), not after a database table. Name DTOs, entities and mappers after the thing they hold (`CatalogFoodDto`).
- The feature's module, main controller, service, repository, schemas and a lone DTO mapper (`<name>-dto.mapper.ts`) stay at its root. Tests sit next to the file they test.

`meal-plans` is the example to follow:

```
meal-plans/
├── meal-plans.module.ts, .controller.ts, .service.ts, .repository.ts, .schemas.ts
├── meal-plans.types.ts       internal types, such as what the repository writes
├── mappers/                  database rows to the API's DTOs, catalog foods to meal items
├── ai/                       generate, regenerate and swap: the service, the week generator, the meal swapper,
│                             the LLM calls, prompts and answer schemas
├── planned-meals/            what changes or maps a single meal, such as the "eaten" checkbox. Creating and
│                             replacing meals stays in the plan's repository, which saves them with the plan
├── utils/                    pure helpers, such as the week layout (meal-plan-builder.ts)
│   └── calculations/         nutrition, cost, calorie target and portion math
└── meal-feedback/            meal ratings
```

## Routes and controller handler names

Every route and handler follows one of these patterns, so the path and method name alone say what an endpoint does.

- Paths: `api/` prefix, then kebab-case resource nouns (`body-measurements`, `meal-plans`). Plural for collections. No verbs in paths, except custom actions below.
- Never take the acting user's id from the path, query or body. It always comes from `@CurrentUserId()`.

**The signed-in user's own account** (`users`): path `me`, handlers end in `Me`.

| Route | Handler |
| --- | --- |
| `GET me` | `getMe` |
| `PATCH me` | `updateMe` |
| `DELETE me` | `deleteMe` |

**One row per user** (`body-measurements`, `planner-settings`): no id and no `me`; the controller path is the resource. Handlers end in `Mine`.

| Route | Handler |
| --- | --- |
| `GET /` | `getMine` |
| `PATCH /` | `updateMine` |

**Collections the user owns** (`foods`, `meal-plans`): `:id` in the path, read with `@Param('id', ParseUUIDPipe) id: string`, so a malformed id answers 400 instead of reaching the database. No Zod schema for a lone id; use one only when a route has several params or rules beyond a UUID. The service still checks the row belongs to the user and answers 404, not 403, when it doesn't.

| Route | Handler |
| --- | --- |
| `GET /` | `list` |
| `GET /:id` | `getById` |
| `POST /` | `create` |
| `PATCH /:id` | `update` |
| `DELETE /:id` | `delete` |

**Custom actions** that are not create, read, update or delete: `POST` to a kebab-case verb under the resource, with a handler named for the action in camelCase (`POST :id/regenerate` → `regenerate`). Actions on `me` include `My` (`POST me/password` → `changeMyPassword`). Auth routes follow this too (`sign-in` → `signIn`).

Rules for all of them:

- `PATCH` for partial updates (the body is the feature's `update…Schema`, a `.partial()` of the shared schema). Do not add `PUT`.
- Status codes: `POST` that creates returns 201 (Nest's default); `POST` actions that create nothing set `@HttpCode(200)`, or `@HttpCode(204)` when they return no body; `DELETE` returns 204.
- Handler names describe the HTTP operation; service names describe the business operation (`getMine` → `service.getByUserId(userId)`, `deleteMe` → `service.deleteAccount(userId)`). Do not name a handler after the service method it calls.

## Type names

The suffix says what a type is, so a reader knows it without opening it:

| Suffix | What it is | Example |
| --- | --- | --- |
| `XDto` | What travels between the web app and the API, either way (shared package) | `MealPlanDto` |
| `XEntity` | What a repository reads: a database row with its `include`, defined in the repository next to it | `MealPlanEntity` |
| `CreateXData`, `ReplaceXData` | What a repository writes, when no request DTO already has the same fields (`<feature>.types.ts`) | `CreateMealPlanData` |
| `XInput` | A function's parameter object | `RateMealInput` |
| `GeneratedX` | What the LLM answers | `GeneratedMeal` |

- Export a type only when another file uses it. A type used by one file stays unexported; a private method's parameters stay inline.
- Do not declare a second type for the same fields. Build on the existing one (`Omit<PlannerSettings, 'avoidedAllergens' | 'isAutoGenerateEnabled'>`).
- Write functions as `function` declarations; no separate function types for a single function.

## Functions and reuse

- Reuse existing helpers before writing duplicate logic. Extract shared logic into clearly named helpers with explicit inputs and return types.
- Keep functions focused on one responsibility. Split large functions when they mix responsibilities or become difficult to follow, using small helper functions with meaningful names.
- Keep feature-specific helpers near their feature. Move helpers into shared code only when multiple features need them.
- Prefer pure helpers for calculations and transformations. Keep database calls and other side effects explicit.
- Use TypeScript types for inputs, outputs, and domain models. Avoid `any` unless there is a documented reason.

## Validation, access, and errors

- Always validate incoming request bodies, query parameters, and route parameters with Zod schemas at the API boundary before passing them to services. Validate numeric ranges, units, and allowed values; explicitly define any coercion and unknown-field handling. Infer TypeScript input types from the schemas to keep runtime validation and types aligned.
- Enforce business constraints in services, including nutrition target consistency and budget limits. Do not rely on frontend validation.
- Authenticate protected endpoints and enforce ownership checks for every profile and saved-plan operation. Derive the acting user from trusted authentication context rather than accepting a client-supplied owner ID.
- Return consistent errors with appropriate HTTP status codes. Do not expose stack traces, database internals, credentials, or sensitive profile data in responses or logs.
- Handle asynchronous failures explicitly. Do not swallow errors or return a successful response when an operation fails.

## Persistence and meal-planning logic

- Use parameterized queries or the existing database client's safe query API. Use transactions for related writes that must succeed or fail together.
- **Dates.** A calendar day (`weekStartDate`, `today`) is ISO text (`"2026-12-20"`) everywhere in our code; a moment in time (`createdAt`, `savedAt`) is a `Date`. Only the repository converts a day, with `isoDateToUtcDate` when writing or searching and `utcDateToIsoDate` when reading, so an entity's day fields are already text. Never build a day from local time (`new Date(year, month, day)`, `getDate()`) in the API.
- Keep nutrition units, currency, and price bases consistent. Preserve calculation precision and round only for display; verify the unrounded cost against the budget.
- Use the Mifflin–St Jeor specification in `PRD.md` (FR-3a) for calorie estimation. Keep the resting-energy calculation in a pure helper, separate activity adjustment from it, and never treat resting expenditure as the full-day target. Do not invent missing inputs, activity factors, or macro splits. Verify both equation options against the documented reference calculations when implementing the estimator.
- Keep generation bounded and distinguish a failed search from proof that a plan is impossible. Never silently relax nutrition targets or increase the user's budget.
- Save the input, nutrition, portion, and price snapshots needed to keep saved plans stable when profiles or catalog data change.

## External services and secrets

- Keep API keys and other secrets only in `mealplanner-api/.env`. Declare and validate each one in `src/config/env.schemas.ts` and read it through the project's configuration, never through `process.env` scattered in feature code. Never hardcode secrets or commit credentials.
- Keep `.env` git-ignored. `.env.example` lists every variable name with a placeholder value only.
- Never log, return, or put in error messages a secret, an `Authorization` header, or a raw provider error that might contain one.
- Wrap each external API (such as the LLM provider) in its own module under `src/infrastructure/`, injected into the features that need it, so tests can replace it with a mock.
- Treat external responses as untrusted input: parse them with a Zod schema before use, and verify any numbers the plan depends on on the server.
- Give every external call a timeout. Map provider failures (timeouts, rate limits, invalid responses) to the project's own exceptions instead of passing them through to the client.

## Execution and verification

- Use existing permitted checks appropriate to the change. Focus tests on business rules, authorization boundaries, calculations, and failure cases rather than mirroring implementation details.
- Tests run on Vitest. In every test file (`*.spec.ts`, `*.e2e-spec.ts`), import the functions it uses from `vitest` (`describe`, `it`, `expect`, `beforeEach`, `afterEach`, `vi`, ...) instead of relying on globals. Type each mock with the function it replaces (`vi.fn<MealPlansRepository['findByWeekForUser']>()`) so `mockResolvedValue` is type-checked.
- Inspect check scripts before running them. The current backend lint script includes `--fix` and modifies files; treat it as a modifying action rather than a read-only check.
