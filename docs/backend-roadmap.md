# Backend roadmap

What is built in `mealplanner-api` and what is left, in build order. Updated after
each finished item. Scope comes from `PRD.md` (section 15 has the original order).

Last updated: 2026-12-15

## Done

- [x] Auth: sign-up with all onboarding data in one transaction, sign-in, refresh, sign-out (`api/auth`)
- [x] Account: get, update, change password, delete (`api/users/me`)
- [x] Body measurements: get and update (`api/body-measurements`)
- [x] Planner settings: get and update (`api/planner/settings`)
  - goal and daily targets, with the 4P + 4C + 9F check on the merged values
  - eating style, weekly budget, automatic weekly generation switch
  - foods to avoid: allergens + catalog foods (many-to-many, replaced with `set`)
- [x] Calorie estimate, public, saves nothing (`POST api/planner/settings/estimate-targets`)
- [x] Catalog list, public, optional diet filter (`GET api/planner/foods/catalog`)
- [x] Meal plan data model (`prisma/schema/meal-plans/`): `MealPlan` (one per user per
  week, week starts Sunday, server `status`, `savedAt` null = draft, daily target and
  weekly budget snapshots), `PlannedMeal` (`dayIndex` 0 = Sunday, `slot`, LLM `name`
  and `preparationSteps`), `PlannedMealItem` (optional catalog link, food and price
  snapshot, quantity). Totals are calculated from items, not stored.
- [x] Saved plans (`api/planner/meal-plans`): list saved plans (`GET`), reopen one with
  per-item, per-meal, per-day and weekly totals and costs calculated from the
  snapshots (`GET :id`), save a draft (`POST :id/save`), delete (`DELETE :id`). Every
  query is scoped to the owner; another user's plan answers 404.
- [x] Meal "eaten" checkbox (not in the PRD, added 2026-12-16): `PlannedMeal.isConsumed`
  (default false) and its own toggle route `POST :id/meals/:mealId/toggle-consumed`
  (no body, returns the new value, `true` or `false`). When swap is built, it should refuse a meal
  already marked eaten.
- [x] Renamed the nutrition basis field `basis` → `measuredPer` (column `measured_per`) on
  catalog foods and planned meal items, renamed in place.

## Next

1. [ ] **Sample plan in the seed:** code written (`prisma/seed-sample-plan.ts`, opt-in with
   `SEED_PLAN_USER_EMAIL`, follows that user's settings, stored as a `MISSES_TARGETS`
   draft). Not run yet, so not type-checked: run it later with a local test account.
   Until then the plan endpoints have no data to return.
2. [ ] **Swap a meal with rebalancing (FR-8).**
3. [ ] **Grocery list (FR-9) and text export (FR-10).** Backend: a grocery list endpoint
   for a plan (items summed by food, grouped by category, with the estimated cost).
   Export is plain text built in the web app (decided 2026-12-16): a copy button per
   meal (`Lunch: <name>` + one `- <food>, <quantity> g|unit(s)` line per item, for
   pasting into a food-logging AI reader such as MacroFactor) and one for the grocery
   list. No export endpoint.
4. [ ] **Plan generation by LLM, built last (replaces the PRD's code heuristic, decided
   2026-12-15).** Prompt = planner settings + the allowed catalog foods (diet-filtered,
   avoided foods and allergens removed). With structured output the LLM returns meal
   names, preparation steps and items as catalog food ids + quantities only. The
   server rejects unknown ids, snaps quantities to portion steps, computes all
   nutrition and cost, checks day tolerances and the weekly budget, retries a bounded
   number of times with the problems, and sets `status`. Adds regenerate (FR-11).
   Needs: tolerances, LLM provider and model, retry limit.
5. [ ] **Weekly cycle (FR-12).** Scheduled job that generates next week's plan for users
   with `isAutoGenerateEnabled`. Depends on item 4. Never the first plan.

## Postponed

- My Foods (FR-5): users' own prices and custom foods. The `user_foods` table was
  dropped; plans use catalog foods at their estimated prices.
- Plan feedback (not in the PRD): an optional `feedback` on `MealPlan`
  (`SUCCESSFUL` / `NEUTRAL` / `UNSUCCESSFUL`), set by the user after the week to say
  whether the plan worked for its goal type. Separate from the server's `status`.

## Small leftovers

- [ ] Rename `update` to `updateMine` in body measurements and planner settings controllers (naming rule in `.claude/rules/backend.md`).
- [ ] Update `PRD.md`: My Foods postponed, targets and budget stored on planner settings, LLM generates the plan (FR-6, FR-7, §12, "works without an API key"), plan status is `MEETS_TARGETS` / `MISSES_TARGETS` (it still says successful / best-effort), per-meal "eaten" checkbox (a plan checkmark, not food logging), per-meal and grocery-list text export built in the web app.
- [ ] Tests: body measurements controller spec, `FoodsService.listCatalog`, auth service, meal plans service and totals helpers, and running the existing suites.
- [ ] Type-level check that shared enums match their Prisma enums (`shared-types.md` asks for it; none exists yet, including the new `MEAL_PLAN_STATUSES`).

## Decisions needed

| Decision | Blocks | Current value |
| --- | --- | --- |
| Activity factors | estimate (built with defaults) | 1.2 / 1.375 / 1.55 / 1.725 / 1.9, version `activity-v1` |
| Default macro split | estimate (built with defaults) | protein 1.8 g/kg, fat 25% of kcal, carbs the rest |
| Day tolerances | Next 2, 4 | proposed ±10% kcal and protein, ±20% carbs and fat |
| LLM provider and model | Next 4 | open |
| Generation retry limit | Next 4 | proposed 2 retries |
