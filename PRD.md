# Meal Planner — Product Requirements Document

Status: Draft for a personal and portfolio project  
Date: December 21, 2026 (revised from December 8 and November 16, 2026)

## 1. Purpose

Macro-tracking apps tell users their daily calorie and macro targets but not what to eat. This application turns a user's daily targets and weekly food budget into a practical seven-day meal plan built from a catalog of everyday foods.

Users enter their targets manually or estimate calorie needs from body measurements. During onboarding they choose how many meals they eat per day, how much variety they want, and which foods or allergens to avoid. A large language model (LLM) writes the meals; the server sizes every portion and calculates every calorie, macro, and price itself, and keeps the week within budget. Users can swap a meal they don't like, tick meals as eaten, and copy meals as text into their tracker.

This is a personal and portfolio project. Nutrition targets, food prices, and calorie calculations are estimates. The product does not provide medical advice or clinical nutrition planning.

## 2. Problem and intended outcome

Planning a week of meals means balancing nutrition, cost, and food preferences at the same time. Most people can get their targets from a tracker, but turning those numbers into meals that fit a budget is tedious trial and error.

The core outcome is a saved weekly plan built only from catalog foods the user can eat that:

- sizes every meal to its share of the daily calories and shows each day's totals next to the targets,
- does not exceed the weekly budget,
- follows the user's chosen meal structure and variety style, and
- explains clearly what to change when no plan within budget is found.

Precision is intentionally approximate. A plan with realistic portions near the targets is more useful than an exact plan with portions like 137 g of rice.

## 3. Target user and project goals

**Primary user:** the author: an adult who tracks macros, shops weekly, and eats a fairly consistent set of foods (for example dairy, chicken breast, rice, bread, quinoa).

**Portfolio goal:** demonstrate product thinking as a junior developer. Trade-offs should be deliberate and documented (see section 12). The demo needs one paid service, the LLM, and uses the cheapest suitable model so a full demo costs very little.

The MVP supports one person per plan. Medical diets, children, and pregnancy-specific planning are outside scope.

## 4. MVP scope

- A user account and editable profile with required body details: age, height, weight, activity level, and the sex-specific equation option.
- **Goal type:** lose fat, maintain, or gain muscle (required).
- **Diet type:** omnivore, vegetarian, vegan, or pescatarian (required), used to keep incompatible foods out of plans.
- **Required onboarding** that collects body measurements, goal and targets, day structure, variety style, foods to avoid, and weekly budget before the first plan.
- Manual entry of daily calories, protein, carbohydrates, and fat, or an estimate based on Mifflin–St Jeor reviewed before use.
- A weekly budget in a single currency: Israeli new shekel (ILS).
- **Food catalog:** seeded foods with nutrition, allergens, diet types, portion limits, and an estimated price. Plans use every catalog food that fits the user's diet and is not avoided.
- **Foods to avoid:** allergen groups (such as gluten, milk, or nuts) and individual catalog foods the user never wants in a plan.
- **Day structure:** 3–6 meals per day, plus an optional snack.
- **Variety style:** meal-prep friendly or some variety.
- **Weekly cycle:** each plan covers one calendar week, Sunday to Saturday, and starts from the full weekly budget. The user generates each week's plan with a button.
- Seven-day plan generation by an LLM, with portions, nutrition, and cost calculated and checked by the server.
- Daily totals compared with targets, and weekly cost compared with budget.
- **Regenerate** a plan, keeping the meals already eaten.
- **Swap a meal:** the LLM writes one new meal for that mealtime.
- **"Eaten" checkbox** on each meal.
- **Copy as text:** each meal as plain text for pasting into a tracker.
- Reopening the plans of past weeks.
- Clear, actionable feedback when no plan within budget is found.

## 5. Main user journeys

### A. Onboarding (first sign-in, required)

1. The user creates an account.
2. **Body measurements:** they enter their age, height, weight, activity level, and sex-specific equation option. All are required, so every user can estimate their calories.
3. **Goal and targets:** they choose a goal type (lose fat, maintain, or gain muscle). Then they choose "Enter my goals" or "Estimate my calories" (journey B, pre-filled from step 2). They review final daily calories, protein, carbohydrates, and fat.
4. **Eating style:** they choose their diet type, the number of meals per day (3–6), whether to include a snack, and a variety style (meal-prep friendly or some variety).
5. **Foods to avoid:** they tick any allergen groups to avoid (gluten, milk, eggs, peanuts, tree nuts, fish, shellfish, soy, sesame) and, optionally, search for individual foods they don't eat. Nothing is ticked by default. The step warns when their diet and choices leave no protein or no carbohydrate food.
6. **Budget:** they enter a weekly food budget in ILS.
7. They submit onboarding and land on the planner, which shows a "Generate weekly meal plan" button. No plan is generated automatically after signup; the user generates the first plan themselves (journey C).

Every onboarding setting can be edited later from the settings screens.

### B. Estimate calorie needs

1. The user selects "Estimate my calories."
2. Saved profile measurements pre-fill the form, and missing fields are requested.
3. The user reviews height, weight, age, activity level, and the sex-specific Mifflin–St Jeor equation option used for the estimate.
4. The application shows estimated daily calories and explains the method and assumptions in plain language.
5. It proposes daily macro targets using a documented default split. The user can edit calories and macros before continuing.

### C. Generate and review a weekly plan

1. The user opens the planner, which shows their current targets, budget, and preferences, with a link to settings for changing them before generating.
2. They select "Generate weekly meal plan". They see seven days of named meals with portions, daily totals compared with targets, and the weekly cost compared with the budget.
3. The plan is stored right away. Past weeks can be reopened from the dashboard.
4. If they don't like the week, they select "Regenerate": every meal not eaten yet is replaced with different meals.
5. When a new week starts, the previous plan stays available from the dashboard, and the new week starts from the full weekly budget.

### D. Swap a meal

1. In a plan, the user selects a meal of today or a later day that is not eaten yet and chooses "Swap."
2. The LLM writes one new meal for the same mealtime, different from the one it replaces. The server sizes it to the calories of the meal it replaces.
3. The new meal replaces the old one in place. The day's other meals are not changed, and the plan shows the new day and week totals.

### E. Track and export

1. As the week goes on, the user ticks each meal they have eaten. An eaten meal can no longer be swapped, and regenerating the plan keeps it.
2. From a meal, the user copies it as text formatted for pasting into a macro tracker.

### F. Return with a saved profile

1. The user signs in again and goes straight to the planner. Onboarding is not repeated.
2. Saved measurements and preferences remain editable.
3. A new plan uses the current settings. Existing plans keep the inputs used when they were generated.

## 6. Functional requirements

### FR-1: Account, profile, and onboarding

- Support account creation, sign-in, and sign-out.
- Store the user's display name and required body details: age in completed years, height in cm, weight in kg, and the sex-specific equation option. Every user provides them during onboarding, including users who enter targets manually.
- Store a required activity level for every user, so calorie estimation is always available.
- Store a required goal type: lose fat, maintain, or gain muscle. The goal type describes the user's intent and is shown with their targets. It never changes calories or macros automatically; the user sets or confirms targets that match it.
- Store a required diet type: omnivore, vegetarian, vegan, or pescatarian (see FR-5).
- Require onboarding to be complete (targets, budget, foods to avoid, day structure, variety style) before the first plan can be generated. Onboarding is all-or-nothing: nothing is saved until the final step is submitted, and leaving onboarding before then discards the entered data. The final submission creates the account, its body measurements, and its planner settings together, or nothing.
- Allow every profile and preference field to be viewed and edited, with units and validation shown beside inputs. Planner settings are updated in sections (targets, eating style, foods to avoid, budget).
- Let the user upload an optional profile photo (JPG or PNG, up to 2 MB). A new photo replaces the old one, and deleting the account deletes it. Photos are public to anyone who has the link.
- Persist settings across sessions and isolate each user's data.
- Do not overwrite saved profile data merely because the user edits a planning form; saving profile updates must be explicit.

### FR-2: Nutrition targets

- Offer a clear choice between manual targets and calorie estimation.
- Treat calories and macro targets as daily values.
- Require positive numeric values for calories and each macro in the manual flow; reject missing, nonnumeric, or negative values.
- Let the user enter calories, protein, and carbohydrates and derive fat, or enter all four. Use the approximate relationship `kcal = 4 × protein g + 4 × carbohydrate g + 9 × fat g`.
- If the user enters all four values and they differ from that relationship by more than 10% of the calorie target, reject them with a clear message.
- Never silently change user-entered targets. Show the final targets for review.

### FR-3: Calorie estimation

- Use the simplified Mifflin–St Jeor equation consistently on the server to estimate resting energy expenditure (REE), in kcal/day.
- Require every input needed by that method and validate supported ranges before calculation.
- Show the calculated calorie estimate, suggested macro targets, and an explanation of the assumptions.
- Allow the user to edit the proposed targets, which then pass the same validation as manually entered targets.
- Pre-fill available profile measurements and identify missing fields clearly.
- Include a short notice that the result is an estimate for general meal planning.

#### FR-3a: Mifflin–St Jeor method

Required inputs: weight in kilograms (`W`), height in centimeters (`H`), age in completed years (`A`), and an explicitly selected sex-specific equation option.

```text
Male equation:   REE = 10 × W + 6.25 × H − 5 × A + 5
Female equation: REE = 10 × W + 6.25 × H − 5 × A − 161
```

The original study developed this equation using adults aged 19–78. Support that age range and reject unsupported ages rather than extrapolating silently. Source: [Mifflin et al., 1990 — original study](https://pubmed.ncbi.nlm.nih.gov/2305711/).

- Explain why the equation option is requested. Do not infer it from a name or gender identity, and do not invent an alternative coefficient. The option is required for every user (FR-1).
- Validate all inputs with Zod before calculation: finite positive height and weight, integer age within the supported range, and an allowed equation option. Document any additional supported measurement bounds before implementation.
- REE describes resting expenditure. Do not use it directly as the full-day target. Estimate maintenance calories as `REE × activity factor`, using an explicitly chosen activity level and a documented, versioned factor table (`activity-v1`: 1.2, 1.375, 1.55, 1.725, 1.9).
- Activity factors are separate assumptions, not part of the Mifflin–St Jeor equation. Never assume a factor for a missing activity level.
- Default to maintenance estimation. Do not automatically apply weight-loss deficits or weight-gain surpluses, whatever the goal type. The user reviews, edits if needed, and confirms the final daily target.
- The equation does not calculate protein, carbohydrates, or fat. Keep macro suggestions separate and editable (default split: protein 1.8 g per kg, fat 25% of calories, carbohydrates the rest).
- Keep full precision through calculations and round only displayed results.
- Treat this as a general adult estimate. Pregnancy, breastfeeding, and condition-specific nutrition are outside scope.
- Reference calculation for verification: at 70 kg, 175 cm, and age 30, the male equation returns `1648.75 kcal/day` and the female equation returns `1482.75 kcal/day`, before any activity adjustment.

### FR-4: Weekly budget and cost

- Require a positive weekly food budget for one person and display its currency.
- Use one currency throughout the MVP: Israeli new shekel (ILS). Do not perform currency conversion.
- Weekly is the only budget period in the MVP. Each week starts from the full weekly budget; unspent budget does not carry over to the next week.
- **Per-meal budget guide:** the LLM is told each meal's even share of the weekly budget (`weekly budget ÷ 7 ÷ meals per day`, with the snack counted as a meal). The share is a guide, not a cap: a meal or a day may cost more or less than its share.
- **Cost basis: food eaten.** Plan cost is the quantity of each food used across all planned meals × its estimated catalog price. Label it as an estimate based on food eaten. Package rounding, store totals, and delivery charges are out of scope.
- Keep full precision during calculation (exact decimals, never floating point) and round only displayed values.
- **The weekly budget is a hard check on generate, regenerate, and swap.** The unrounded weekly cost of a stored plan must not exceed it; on regenerate, the eaten meals that stay count toward that cost.
- When a generated week is over budget, ask the LLM again, telling it the last week's cost, at most two more times. If every attempt is over budget, store nothing and say so (for example "We could not find a plan within your weekly budget. Try a higher budget or fewer foods to avoid."). Never raise the budget automatically, and do not claim no plan exists just because the search failed.
- **A swap has the same hard check:** the week's cost with the new meal must not exceed the plan's weekly budget. When it does, ask the LLM again, telling it that cost, at most two more times, then refuse the swap and leave the plan unchanged.

### FR-5: Food catalog and foods to avoid

- Provide a seeded food catalog with name, category (protein, carbohydrate, dairy, fat, fruit/vegetable, other), nutrition per 100 g or per unit, the mealtimes each food suits, the diet types it fits, an estimated ILS price with the quantity it is for, and a portion step with minimum and maximum portions.
- Tag each catalog food with the allergen groups it contains: gluten, milk, eggs, peanuts, tree nuts, fish, shellfish, soy, sesame.
- **Foods to avoid:** store the allergen groups and individual catalog foods the user avoids. Generation never offers a food that contains an avoided allergen or is avoided by name. Like diet type, this is a planning filter based on catalog tags, not an allergy or medical guarantee; the screen says so.
- **Mealtimes** are times of day: breakfast, mid-morning (about 10:30), lunch, afternoon (about 16:00), dinner, evening, and snack. A day's mealtimes follow from meals per day: 3 meals = breakfast, lunch, dinner; 4 adds afternoon; 5 adds mid-morning; 6 adds evening. The optional snack is the snack mealtime.
- **Diet type:** the food catalog shows only foods that fit the user's diet type. Generation never offers a food that conflicts with it. Diet type is a preference filter, not an allergy or medical guarantee.
- The foods a plan may use are every catalog food that fits the user's diet type and is not avoided. Users don't build the list item by item.
- Require those foods to include at least one protein-category food and one carbohydrate-category food before generation; otherwise answer with a clear message to avoid fewer foods.
- Users' own prices, custom foods, and their own recipes are postponed (section 14).

### FR-6: Plan generation

- Each plan contains seven days. Each day follows the user's day structure: 3–6 meals plus an optional snack.
- A meal is a named combination of catalog foods with portions, typically one protein source with a carbohydrate source and optional extras, suited to its time of day.
- **Who does what:** the LLM picks foods and writes a short dish name for each meal, using structured output. It returns only catalog food ids and rough quantities. The server checks the answer, sizes every portion, and calculates all nutrition and cost itself from the catalog.
- **Answer checks:** the answer schema is built for each request, so it allows only the food ids that were offered and the user's own mealtimes, and requires exactly the right number of meals per mealtime. An answer that does not match is rejected.
- **Variety style:** the LLM writes a small set of meals per mealtime, and the server rotates them over the seven days in order:
  - *Meal-prep friendly:* 2 meals per mealtime.
  - *Some variety:* 4 meals per mealtime.
- **Meal shares:** every meal, the snack included, takes an even share of the day's calories. The server scales each meal by one factor to reach its share, keeping the LLM's mix of foods.
- **Practical portions:** each quantity is rounded to its food's portion step (for example 25 g for chicken, 20 g for rice, whole eggs) and kept between that food's minimum and maximum. Rounding and limits can leave a day somewhat off its targets; the plan shows each day's totals next to the targets rather than marking days as passing or failing.
- **Budget:** see FR-4.
- The prompt never contains account identity or body measurements: only the settings that shape the plan and the offered foods.
- **Limits:** generate, regenerate, and swap are rate limited per user (2 requests per hour per route). A request makes at most three LLM calls. When the LLM is unavailable or answers invalidly, the request fails with a clear error and nothing is stored.

### FR-7: LLM role and safety

- The LLM never sets nutrition values or prices, and its quantities are only a starting point that the server rescales, rounds, and limits.
- Any food id the LLM was not offered is rejected.
- Send the LLM only what it needs: the plan settings (targets, meals per day, snack, diet type, variety style, budget), the offered foods' nutrition, prices and portion limits, and, when regenerating or swapping, the meal names to avoid or the replaced meal's nutrition.
- Never log or return the API key or a raw provider error.

### FR-8: Swap a meal

- Users can swap any meal of today or a later day that is not marked as eaten, in a draft or saved plan. An eaten meal cannot be swapped, including one ticked while the swap is running.
- A meal from a past day cannot be swapped. "Today" is the user's local date, sent by the web app; the server accepts it only within one day of its own UTC date. Generate and regenerate still fill the whole week.
- The LLM writes one new meal for the same mealtime, told the name, calories, and macros of the meal it replaces. There is no list of alternatives and the user does not pick foods.
- The new meal's calorie target is the replaced meal's calories, and the LLM is asked to match its macros. Portion rounding and limits can leave a small difference. Foods come from the user's current settings, so a food they avoid now is never offered. They must also fit the diet type the plan was built for, so a swap never mixes diets: a vegan week stays vegan until it is regenerated.
- The day's other meals are not rebalanced. The plan's totals are recalculated from the items.

### FR-9: Eaten checkbox

- Each meal has an "eaten" checkbox the user can tick and untick, in a draft or saved plan.
- It is a plan checkmark, not food logging: it records no quantities or times.
- Eaten meals cannot be swapped and are kept when the plan is regenerated.

### FR-10: Copy as text

- Each meal can be copied to the clipboard as plain text: `Lunch: <meal name>` followed by one `- <food>, <quantity> g` (or `unit(s)`) line per item, for pasting into a macro tracker or a food-logging AI.
- The text is built in the web app; there is no export endpoint. Direct integrations with tracker apps are out of scope.

### FR-11: Plan review and persistence

- Display the plan day by day, with each meal's foods, portions, macros, and cost.
- Show daily targets compared with actual nutrition, and the budget compared with the weekly cost.
- A generated plan is stored right away and can be reopened by week. The MVP has no Save or Delete button and no list of saved plans. The API already supports saving (a saved time, empty for a draft) and deleting a plan.
- Store the targets, goal type, budget, day structure, diet type, and variety style the plan was built for with each plan.
- Snapshot each item's food name, category, nutrition, and price, so later catalog changes do not alter a plan's totals. Totals are calculated from the items, never stored.
- Allow regeneration with current settings: every meal not eaten yet is replaced, and eaten meals stay.
- One plan per user per week.

### FR-12: Weekly cycle and automatic generation

- Each plan covers one calendar week, starting on Sunday. Store the week's start date with the plan.
- Users generate a week's plan with a "Generate weekly meal plan" button. The planner links to settings so users can change their preferences first.
- A plan can be generated only for the current week or the next one. For any other week without a plan, the dashboard explains why instead of showing the button.
- Plans from previous weeks remain available, week by week, from the dashboard.

**After the MVP: automatic generation**

- The first plan is always generated by the user with the button, right after onboarding. Automatic generation, when turned on, applies only to later weeks.
- Users can turn on automatic weekly generation in settings. When it is on, the server generates and stores the coming week's plan from the current settings before that week starts.
- An automatically generated plan follows the same rules as a manual one: the same checks, swap, and regeneration.
- Automatic generation never changes the user's settings, targets, or budget.

## 7. Main screens

| Screen | Purpose |
| --- | --- |
| Sign-in / registration | Access the user's account. |
| Onboarding wizard | Account → body measurements → goal and targets → eating style → foods to avoid → budget. |
| Settings | Edit account, body measurements, targets, eating style, foods to avoid, and budget. |
| Dashboard / weekly plan | Seven days of meals, daily totals compared with targets, cost compared with budget, plus generate, regenerate, swap, the eaten checkbox, and copy as text. |

Forms must preserve entered values after validation or generation errors and show loading, empty, success, and failure states. While a generate, regenerate, or swap request runs, that plan's buttons and checkboxes are disabled.

## 8. Example

Inputs: 2400 kcal, 150 g protein, 250 g carbohydrates, 89 g fat, weekly budget 350.00 ILS, 3 meals per day, meal-prep friendly.

Each meal's share is 800 kcal. The LLM suggests a lunch of 150 g chicken breast and 80 g dry rice (about 536 kcal). The server scales both by about 1.49, then rounds: chicken to 225 g (25 g steps) and rice to 120 g (20 g steps), about 803 kcal. It rotates two lunches over the week, adds up the week's cost from the catalog prices, and stores the plan only if that cost is at most 350.00 ILS.

## 9. Data model

| Entity | Key data |
| --- | --- |
| User | ID, first and last name, email, password hash, role, avatar link. |
| BodyMeasurements | User ID (one per user), height, weight, age, activity level, equation option (all required). |
| PlannerSettings | User ID (one per user): goal type, daily calories and macros, diet type, meals per day (3–6), snack enabled, variety style, weekly budget (ILS), avoided allergen groups, avoided catalog foods, automatic weekly generation on or off (not used until after the MVP). |
| CatalogFood | ID, name, category, nutrition basis (per 100 g or per unit), nutrition values, suitable mealtimes, diet types it fits, allergen groups, estimated price and its quantity, portion step and limits. |
| MealPlan | ID, owner ID, week start date (one per user per week), saved time (empty for a draft), settings snapshot (goal, targets, budget, structure, diet, variety). |
| PlannedMeal | Plan ID, day index (0 = Sunday), mealtime, LLM name, eaten flag. |
| PlannedMealItem | Planned meal ID, optional catalog food ID, food snapshot (name, category, nutrition basis and values, price and its quantity), quantity. |

Calculations use a consistent quantity basis. The food catalog is maintained as seed data, and no admin interface is required.

## 10. Quality requirements

- Validate inputs on the server as well as in the interface.
- Enforce ownership checks for every profile and plan operation; another user's plan answers "not found".
- Use established authentication mechanisms and never store plaintext passwords.
- Keep profile measurements, account identity, and authentication secrets out of application logs and out of LLM requests.
- Make forms usable with a keyboard, associate labels with inputs, and communicate errors without relying only on color.
- Support desktop and mobile layouts.
- Proposed performance goal: generate a plan within 30 seconds (up to three LLM calls) and swap a meal within 10 seconds, on a documented local setup with the seeded data.
- Everything except generate, regenerate, and swap works without an LLM API key.

## 11. Acceptance criteria

1. **Onboarding:** A new user cannot generate a plan until onboarding is complete. Leaving onboarding before the final step saves nothing, and a failed final submission leaves no partial account or data.
2. **Structure:** A generated plan has seven days, each with the chosen number of meals (3–6) plus a snack if enabled.
3. **Nutrition:** Recalculating nutrition from a plan's items matches the displayed totals to display rounding.
4. **Budget:** A stored generated or regenerated plan's unrounded weekly cost does not exceed the budget. A week that stays over budget after the retries is not stored and the user is told why.
5. **Allowed foods only:** Every food in a plan fits the user's diet type and contains no avoided allergen or avoided food.
6. **Variety:** Meal-prep friendly plans use 2 meals per mealtime, some-variety plans 4, rotated so no mealtime repeats on consecutive days.
7. **Portions:** Every quantity is a multiple of its food's portion step and within its minimum and maximum.
8. **Estimation:** Given complete valid measurements, the method returns a reproducible estimate and editable macro suggestions.
9. **Swap:** A swap replaces only that meal, in the same mealtime. An eaten meal or a meal from a past day cannot be swapped.
10. **Regenerate:** Regenerating keeps every eaten meal and replaces all the others; no mealtime ends up with two meals.
11. **Copy as text:** A copied meal contains its name and every food and quantity.
12. **LLM safety:** Nutrition and cost always come from the catalog, never from the LLM, and an offered-foods-only answer schema is enforced.
13. **Persistence:** A reopened plan keeps its meals, portions, targets, and costs even after catalog prices or profile measurements change.
14. **Isolation:** One user cannot read or change another user's data.
15. **Weekly cycle:** Each plan stores its week start date, and a user has at most one plan per week.

## 12. Product decisions and rationale

| Decision | Alternatives considered | Why |
| --- | --- | --- |
| The LLM writes the meals, the server owns the numbers | A code heuristic picks foods; the LLM writes the whole plan with nutrition | An LLM proposes meals people would actually eat; a heuristic gives odd combinations. But LLMs are unreliable at arithmetic and prices, so the server sizes portions and calculates nutrition and cost from the catalog. |
| LLM writes a few meal templates per mealtime; the server lays out the week | The LLM writes all 7 days | Fewer tokens, faster, cheaper, and the variety rule is enforced by code instead of hoped for. |
| Cheapest suitable model (OpenAI GPT-6 Luna), bounded retries, rate limits | A larger model; unlimited retries | Meal ideas don't need a frontier model; the server does the hard part. Bounds keep cost and wait time predictable. |
| Weekly budget as a hard check with retry | Budget as a guide only; a code optimizer | The budget is the product's main promise. Telling the LLM the last cost usually fixes an over-budget week; failing clearly is better than a plan the user can't afford. |
| No day tolerances or plan status | Mark days as meeting or missing ±10% / ±20% tolerances | Showing totals next to targets is honest and simpler; a pass/fail label added little and failed plans for small rounding gaps. |
| Per-meal budget share as a guide, weekly total as the hard limit | Hard cap per meal | Some meals cost more by nature (a chicken dinner against an oat breakfast). |
| Swap writes one new meal, no rebalancing | A list of alternatives; rebalancing the rest of the day | One button, one result, and the day's other meals stay as the user planned them. The new meal is sized to the calories of the one it replaces. |
| Regenerate keeps eaten meals | Replace everything; refuse once a meal is eaten | Fits mid-week use: what was eaten stays, the rest of the week is new. |
| Catalog foods at estimated prices | Users' own prices (My Foods); live prices | Rough prices are enough for a personal planner and keep onboarding short. Own prices and recipes are postponed. |
| Onboarding asks what to avoid, not what to include | User picks every food they eat | Most people only need to name a few allergens or dislikes; everything else that fits their diet is available. |
| Even calorie share per meal | Macro emphasis per mealtime | Fewer onboarding choices and a simpler generator. |
| Weekly cycle, generated with a button; automatic generation after the MVP | Automatic generation in the MVP | A week matches how people shop. One click a week is enough to start, and a scheduled job needs the user's time zone first. |
| Cost based on food eaten | Cost of full packages bought | Simpler and needs no package data. |
| Required onboarding | Ask for settings on every plan | The planner needs preferences up front. After onboarding, generating is one click. |

## 13. Open decisions

- Whether the weekly budget stays a hard check, or becomes soft (plan kept, cost shown against the budget).
- What a user's own recipe holds, and how plans use it (postponed My Recipes).
- Grocery list design when it returns: calculated on every read, or a stored snapshot.

Decided since the first draft: the week starts on Sunday; the activity factors (`activity-v1`) and default macro split in FR-3a; the export format in FR-10; the LLM provider and model (OpenAI GPT-6 Luna); 2 retries per request; tolerances and plan status dropped.

## 14. Out of scope for the MVP

- Commercial operation.
- Medical nutrition recommendations or guaranteed weight outcomes.
- Live grocery prices, store integrations, purchases, delivery, and package-size rounding.
- Household planning, multiple currencies, or currency conversion.
- Allergy-safe or therapeutic diet guarantees.
- LLM-set nutrition values or prices.
- Direct tracker app integrations, barcode scanning, wearable integrations, and food logging.
- Budget periods other than weekly.
- Macro emphasis per meal; every meal takes an even share of the day's calories.
- **Postponed:** automatic weekly generation (FR-12), Save and Delete buttons for a plan (the API supports both), users' own prices and custom foods, My Recipes (the user's own recipes, for users with no budget), the grocery list, and feedback on a finished week's plan.

## 15. Implementation sequence

1. Accounts, profile, and the onboarding wizard. ✅
2. Food catalog seed data and foods to avoid. ✅
3. Targets (manual and estimated), budget, and preferences validation. ✅
4. Plan review, reopening, and the eaten checkbox. ✅
5. Plan generation and regeneration by LLM, with portion sizing and the budget check. ✅ (API)
6. Swap a meal. ✅ (API)
7. Connect generate, regenerate, and swap in the web app; copy as text.
8. Verify the acceptance criteria.
9. Deployment.
10. After the MVP: automatic weekly generation.
