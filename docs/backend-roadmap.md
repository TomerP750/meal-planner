# Backend roadmap

What is built in `mealplanner-api` and what is left, in build order. Updated after
each finished item. Scope comes from `PRD.md` (section 15 has the original order).

Last updated: 2026-12-31

## Done

- [x] Auth: sign-up with all onboarding data in one transaction, sign-in, refresh, sign-out (`api/auth`). Sign-up, sign-in and refresh return `AuthDto` (`accessToken` + `user`); refresh reads the user id through the token service's claims mapper.
  - sign-up body: `{ account, bodyMeasurements, plannerSettings }`, settings in sections (2026-12-17)
- [x] Account: get, update, change password, delete (`api/users/me`)
- [x] Avatar upload (built 2026-12-31): `POST api/users/me/avatar`, form-data field `avatar`, JPG or
  PNG up to 2 MB, with the type read from the file's bytes. Stored in the public `avatars` bucket in
  Supabase Storage through `@nestjs/storage`. One file per user, named with the user id, so a new
  photo replaces the old one; the saved link ends in `?v=<time>` so browsers load the new photo.
  `PATCH api/users/me` no longer accepts `avatarUrl`. Deleting the account deletes the photo first
  (unit tested, not yet tried against the real bucket). 403 for the demo user.
- [x] Body measurements: get and update (`api/body-measurements`)
- [x] Planner settings: get and update (`api/planner/settings`)
  - sections (`nutritionTargets`, `eatingStyle`, `foodsToAvoid`, `weeklyBudget`, `isAutoGenerateEnabled`); an update sends whole sections (2026-12-17)
  - goal and daily targets, with the 4P + 4C + 9F check on the sent section
  - eating style, weekly budget, automatic weekly generation switch
  - foods to avoid: allergens + catalog foods (many-to-many, replaced with `set`)
  - favorite foods (built 2026-12-24): read as `favoriteFoodIds` in the settings, changed one at a
    time with `POST` and `DELETE favorite-foods/:catalogFoodId` (204). Picked after sign-up, so not
    in the sign-up body. A food is never on both lists: adding it to one takes it off the other.
    Generate, regenerate and swap prompts ask the LLM to use the favorites it is offered more often.
- [x] Meal ratings (not in the PRD): `POST api/planner/meal-plans/:id/meals/:mealId/rate` (204)
  saves a like or dislike by meal name, replacing any earlier one. The most recent likes and
  dislikes (up to 30 of each) go into the generate, regenerate and swap prompts.
- [x] Calorie estimate, public, saves nothing (`POST api/planner/settings/estimate-targets`)
- [x] Catalog list, public, optional diet filter (`GET api/planner/foods/catalog`)
- [x] Meal plan data model (`prisma/schema/meal-plans/`): `MealPlan` (one per user per
  week, week starts Sunday, `savedAt` null = draft, daily target and
  weekly budget snapshots), `PlannedMeal` (`dayIndex` 0 = Sunday, `mealTime`, LLM `name`),
  `PlannedMealItem` (optional catalog link, food and price
  snapshot, quantity). Totals are calculated from items, not stored.
- [x] Saved plans (`api/planner/meal-plans`; the list route was removed on 2026-12-25, it is
  not in the MVP and the web app never used it): reopen one with
  per-item, per-meal, per-day and weekly totals and costs calculated from the
  snapshots (`GET :id`), save a draft (`POST :id/save`), delete (`DELETE :id`). Every
  query is scoped to the owner; another user's plan answers 404.
- [x] Meal "eaten" checkbox (not in the PRD, added 2026-12-16): `PlannedMeal.isConsumed`
  (default false) and its own toggle route `POST :id/meals/:mealId/toggle-consumed`
  (no body, returns the new value, `true` or `false`). Swap refuses a meal already marked eaten.
- [x] Renamed the nutrition basis field `basis` → `measuredPer` (column `measured_per`) on
  catalog foods and planned meal items, renamed in place.
- [x] Seed (`npm run seed -w mealplanner-api`, ran 2026-12-16): 40 catalog foods; dev
  admin User One, `userOne@example.com` (stored lowercase), ADMIN, local test password
  `12345678`, with default body measurements and planner settings
  (`prisma/seed-users.ts`); a sample draft plan for the dev admin's current week
  (`prisma/seed-sample-plan.ts`). The seed runs with ts-node's
  `experimentalResolver` (set in `tsconfig.json`) so it can load the generated client.
- [x] Plan by week, for the dashboard (decided 2026-12-16, built 2026-12-20).
  `GET api/planner/meal-plans/week/:weekStartDate` returns `{ mealPlan: MealPlanDto | null }`:
  `null` is the dashboard's empty week, not a 404. The param must be a real date that falls
  on a Sunday (400 otherwise). Shared week-date helpers in `@mealplanner/shared`
  (`meal-plans/week-dates.ts`) work on `YYYY-MM-DD` in UTC, so both apps agree weeks run
  Sunday to Saturday; the web app decides "today" from the user's local date and keys the
  query by the week's Sunday. The dashboard's eaten checkbox calls the toggle route.
- [x] Request validation (2026-12-20): `StandardSchemaValidationPipe` is registered
  globally (`APP_PIPE` in `app.module.ts`). Before this, `@Body({ schema })` and
  `@Query({ schema })` only attached the schema and nothing checked it.
- [x] Unit tests on Vitest (2026-12-20): Nest 12 ships only as ES modules, which the
  CommonJS Jest setup cannot load. `npm test` runs Vitest (`vitest.config.mts`, no SWC
  plugin needed); the meal plans service and the week param schema are covered.

## Next

1. [x] **Text export (FR-10), web app only.** Plain text built in the web app (decided
   2026-12-16): a copy button per meal (`Lunch: <name>` + one
   `- <food>, <quantity> g|unit(s)` line per item, for pasting into a food-logging AI
   reader such as MacroFactor). No export endpoint. A grocery list copy button waits
   for the grocery list (postponed).
2. [x] **Plan generation by LLM, built last (replaces the PRD's code heuristic, decided
   2026-12-15).** Prompt = planner settings + the allowed catalog foods (diet-filtered,
   avoided foods and allergens removed). With structured output the LLM returns meal
   names and items as catalog food ids + quantities only (no preparation steps,
   column dropped 2026-12-21). The
   server rejects unknown ids, snaps quantities to portion steps, computes all
   nutrition and cost, and retries a bounded number of times when the output is
   invalid. No day tolerances and no plan `status` (removed 2026-12-16): the plan
   shows each day's totals next to the targets. Adds regenerate (FR-11).
   **Built (2026-12-21):** `POST api/planner/meal-plans` generates and stores a draft
   (409 when the week already has a plan); `POST :id/regenerate` replaces every meal not
   eaten yet with meals named differently (eaten meals stay, and their day and mealtime get no
   new meal), and makes the plan a draft again.
   The LLM (OpenAI GPT-6 Luna via `@nestjs/ai`) writes 2 (meal prep) or 4 (variety)
   meal templates per mealtime; the answer schema is built per request, so only offered food
   ids and the user's mealtimes are allowed. The server scales each meal to an even share of
   the daily calories, rounds to the portion step, clamps to each food's min and max,
   and rotates the templates over the 7 days. 422 when the avoided foods leave no protein
   or no carbohydrate food; LLM failures answer 503 / 502 (`AiExceptionFilter`).
   The weekly budget is a hard check on generate and regenerate (built 2026-12-21): the
   week's cost (eaten meals kept by regenerate included) must be at most the budget; when it
   is not, the LLM is asked again, told the last week's cost, at most 2 times, then 422.
   Swap has the same check and retries (added 2026-12-25), against the plan's own budget.
   Generate accepts only the current week and the next one (built 2026-12-23), else 422. The
   check allows a day either side of the server's UTC date, since the user's date can differ.
3. [x] **Swap a meal by LLM (FR-8, changed 2026-12-16, built 2026-12-21).** A "Swap" button
   on the meal: the LLM writes one new meal for that mealtime. No list of alternatives, no
   user-picked foods, and the day's other meals are not rebalanced.
   `POST :id/meals/:mealId/swap` (body: `today`, the user's local date; returns the whole
   plan): 422 when the meal's day has passed (added 2026-12-27), 404 when the meal is
   not in the user's plan, 409 when it is eaten, including when it is ticked while the LLM
   answers (the write only replaces a meal that is still not eaten). The prompt has the
   mealtime and the replaced meal's name, calories and macros; foods come from the user's
   current settings and must also fit the plan's diet type (added 2026-12-27). The new meal is sized to the replaced meal's calories (changed
   2026-12-25). Generate, regenerate and swap are rate limited with `@LlmRateLimit()`
   (2 requests per user per hour, per route).
4. [ ] **"Try the demo" button (not in the PRD, decided 2026-12-27).** One click signs a visitor
   in to a shared, ready-made account, so recruiters can skip the sign-up wizard.
   - [x] Seed: `prisma/seed-demo-user.ts` creates Demo User (`demo@example.com`) in every
     environment, with a random password nobody knows, and a sample week whose portions are
     sized by `resizeMealsToKcalTarget`. Not run yet.
   - [ ] Written, not yet tried in the running app: `POST api/auth/start-demo` (also copies the
     newest plan into the current week when it has none), 403 for account changes and deletion,
     the landing page button, and the LLM limit counted per IP address for demo visitors.
5. [ ] **Automatic weekly generation (FR-12), after the MVP (decided 2026-12-27).** Scheduled job that generates next week's plan for users
   with `isAutoGenerateEnabled`. Depends on item 2. Never the first plan.
6. [ ] **Macro split by percentages (idea noted 2026-12-29).** Today the user enters grams, and
   the server sizes meals to calories only. Resizing a meal keeps its macro percentages, so:
   - [ ] Prompt: tell the LLM the split to aim for (for example 50% carbs, 30% protein, 20% fat
     of the calories), calculated from the saved targets.
   - [ ] Web app: preset buttons above the daily targets that fill in the grams, still editable.
     Only grams are saved, so no database or API change. The presets' percentages are still
     open; record them in `PRD.md` once decided.

## Postponed

- Save and Delete buttons for a plan in the web app (decided 2026-12-27). Every plan is stored
  when it is generated, and regenerate covers changing a week. The API routes stay
  (`POST :id/save`, `DELETE :id`).
- Grocery list (FR-9) with "in cart" ticks, removed 2026-12-16 after being built. Open
  choice for when it returns: (a) calculated on every read from the plan's items, ticks
  in a `MealPlan` ↔ `CatalogFood` join table, always matches the plan after a swap; or
  (b) a "Create grocery list" button that stores a `GroceryList` + `GroceryListItem`
  snapshot (with `isInCart` on the item), stale after a swap until recreated (changes
  FR-9). Either way, a stored `cost` on `PlannedMealItem` would let Prisma `groupBy`
  sum quantity and cost without raw SQL. The `_FoodsInCart` table from migration
  `add_foods_in_cart` is dropped by a later migration.

- My Recipes (replaces the PRD's My Foods, FR-5, decided 2026-12-16): the user's own
  recipes. Only for users with no weekly budget set (decided 2026-12-16), which needs
  the budget to become optional first: today `weeklyBudget` is required at sign-up
  and NOT NULL. What a recipe holds is still open. The `user_foods` table was dropped;
  plans use catalog foods at their estimated prices.
- Plan feedback (not in the PRD): an optional `feedback` on `MealPlan`
  (`SUCCESSFUL` / `NEUTRAL` / `UNSUCCESSFUL`), set by the user after the week to say
  whether the plan worked for its goal type.
- Plan status and day tolerances (removed 2026-12-16): a server `status`
  (`MEETS_TARGETS` / `MISSES_TARGETS`) from checking each day against tolerances
  (proposed ±10% kcal and protein, ±20% carbs and fat). Dropped by migration
  `remove_meal_plan_status`; the plan shows totals next to targets instead.

## Small leftovers

- [x] Update `PRD.md` (2026-12-21): LLM generation, budget check, swap, regenerate keeping eaten meals, eaten checkbox, copy as text, planner settings, postponed My Foods / My Recipes / grocery list, no tolerances or plan status.
- [ ] Tests: all unit specs (2026-12-21) and the auth e2e test (2026-12-27, `vitest.e2e.config.mts`) run on Vitest. Still to remove: `jest`, `ts-jest` and `@types/jest`, with the `jest` block, `test:cov` and `test:debug` in `package.json` and the `jest` types in `tsconfig.json`. Still to write: body measurements controller spec, `FoodsService.listCatalog`, auth service, the other meal plans service methods, and the totals helpers.
- [x] Docker Compose: `OPENAI_API_KEY` is passed to the API container (the API requires it at startup), and the README's Docker section covers it.
- [x] The `llm` throttler counts per user (fixed 2026-12-27). It counted per IP, because `ThrottlerGuard` ran before the auth guard had set `req.user`. `AppModule` now registers both guards, auth first; `test/llm-rate-limit.e2e-spec.ts` covers it. Counts stay in memory, so they reset when the API restarts; move them to Redis when there is more than one server.
- [ ] Set Express `trust proxy` for the chosen host when deploying. Behind a proxy, `req.ip` is the proxy's address, so the limits that count by IP would treat all users as one.
- [ ] Type-level check that shared enums match their Prisma enums (`shared-types.md` asks for it; none exists yet).

## Decisions needed

| Decision | Blocks | Current value |
| --- | --- | --- |
| Activity factors | estimate (built with defaults) | 1.2 / 1.375 / 1.55 / 1.725 / 1.9, version `activity-v1` |
| Default macro split | estimate (built with defaults) | protein 1.8 g/kg, fat 25% of kcal, carbs the rest |
| Weekly budget as a hard check | Next 2, 3 | building it hard (2026-12-21): over budget → retry with feedback → 422; may be softened later (plan kept, cost shown against the budget) |
| LLM provider and model | Next 2, 3 | OpenAI GPT-6 Luna (`gpt-6-luna`) only, via `@nestjs/ai` and `@ai-sdk/openai` |
| Generation retry limit | Next 2, 3 | decided 2026-12-21: 2 retries per request (at most 3 LLM calls), separate from the rate limit of 2 requests per user per hour |
