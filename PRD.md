# Meal Planner — Product Requirements Document

Status: Draft for a personal and portfolio project  
Date: December 7, 2026 (revised from November 16, 2026)

## 1. Purpose

Macro-tracking apps tell users their daily calorie and macro targets but not what to eat. This application turns a user's daily targets, weekly food budget, and the foods they actually buy into a practical seven-day meal plan.

Users enter their targets manually or estimate calorie needs from body measurements. During onboarding they list the foods they eat with the prices they pay, choose how many meals they eat per day, and choose how much variety they want. The planner fits portions so each day lands near the targets and the week stays within budget. Users can swap meals they don't like, get a grocery list, and export the plan to their tracker.

A large language model (LLM) is an optional enhancement that names meals and writes short preparation notes. It never decides quantities, nutrition, or prices, and the core product works without it.

This is a personal and portfolio project. Nutrition targets, food prices, and calorie calculations are estimates. The product does not provide medical advice or clinical nutrition planning.

## 2. Problem and intended outcome

Planning a week of meals means balancing nutrition, cost, and food preferences at the same time. Most people can get their targets from a tracker, but turning those numbers into meals that fit a budget is tedious trial and error.

The core outcome is a saved weekly plan built only from the user's own foods that:

- lands close to the daily targets (see FR-6 tolerances),
- does not exceed the weekly budget,
- follows the user's chosen meal structure and variety style, and
- explains clearly what to change when the constraints cannot be met.

Precision is intentionally approximate. A plan that lands near the targets with realistic portions is more useful than an exact plan with portions like 137 g of rice.

## 3. Target user and project goals

**Primary user:** the author: an adult who tracks macros, shops weekly, and eats a fairly consistent set of foods (for example dairy, chicken breast, rice, bread, quinoa).

**Portfolio goal:** demonstrate product thinking as a junior developer. Trade-offs should be deliberate and documented (see section 12). The demo must work end to end without paid services.

The MVP supports one person per plan. Medical diets, children, and pregnancy-specific planning are outside scope.

## 4. MVP scope

- A user account and editable profile with saved body measurements.
- **Required onboarding** that collects targets, weekly budget, My Foods, day structure, and variety style before the first plan.
- Manual entry of daily calories, protein, carbohydrates, and fat, or an estimate based on Mifflin–St Jeor reviewed before use.
- A weekly budget in a single configured currency.
- **My Foods:** the user's food list with their own prices, chosen from a seeded food reference or added manually.
- **Day structure:** 3–6 meals per day, plus an optional snack.
- **Variety style:** meal-prep friendly or some variety.
- Seven-day plan generation that fits portions to the targets and budget.
- Daily totals compared with targets, and weekly cost compared with budget.
- **Swap a meal**, with the rest of that day rebalanced.
- **Grocery list** of total quantities for the week.
- **Export to tracker** as copyable text (format to be finalized; see section 13).
- Saving and reopening plans.
- Clear, actionable feedback when a plan is infeasible.
- **Optional LLM step** for meal names and short preparation notes.

## 5. Main user journeys

### A. Onboarding (first sign-in, required)

1. The user creates an account.
2. **Targets:** they choose "Enter my goals" or "Estimate my calories" (journey B). They review final daily calories, protein, carbohydrates, and fat.
3. **Budget:** they enter a weekly food budget and review the currency.
4. **My Foods:** they pick their staples from the seeded food reference (nutrition prefilled) and enter what they pay, for example "chicken breast, 1 kg, 9.00". They can also add a custom food with its nutrition per 100 g.
5. **Day structure:** they choose the number of meals per day (3–6) and whether to include a snack.
6. **Variety style:** they choose meal-prep friendly or some variety.
7. They generate their first plan.

Every onboarding setting can be edited later from the profile and settings screens.

### B. Estimate calorie needs

1. The user selects "Estimate my calories."
2. Saved profile measurements pre-fill the form, and missing fields are requested.
3. The user reviews height, weight, age, activity level, and the sex-specific Mifflin–St Jeor equation option used for the estimate.
4. The application shows estimated daily calories and explains the method and assumptions in plain language.
5. It proposes daily macro targets using a documented default split. The user can edit calories and macros before continuing.

### C. Generate and review a weekly plan

1. The user opens the planner, which shows their current targets, budget, foods, and preferences.
2. They generate a plan and see seven days of meals with portions, daily totals compared with targets, and the weekly cost compared with the budget.
3. If the LLM is available, meals show a short name ("Chicken rice bowl") and preparation notes. Otherwise meals show their ingredient list with a generic label ("Lunch").
4. They save the plan and can reopen it later.

### D. Swap a meal

1. In a plan, the user selects a meal and chooses "Swap."
2. The application offers alternative meals built from My Foods for that slot.
3. After the user picks one, the application adjusts portions of the day's other meals to bring the day back within tolerance, keeping the week within budget.
4. If rebalancing fails, the application explains why, for example "this swap leaves Tuesday 25 g short on protein". The user can keep the swap anyway (and the day is marked out of tolerance) or cancel.

### E. Grocery list and export

1. From a plan, the user opens the grocery list. It shows total quantities for the week, grouped by food category, with the estimated cost of each line.
2. The user can export the plan as text formatted for pasting into a macro tracker.

### F. Return with a saved profile

1. The user signs in again and goes straight to the planner. Onboarding is not repeated.
2. Saved measurements, foods, and preferences remain editable.
3. A new plan uses the current settings. Existing plans keep the inputs used when they were generated.

## 6. Functional requirements

### FR-1: Account, profile, and onboarding

- Support account creation, sign-in, and sign-out.
- Store the user's display name and optional body measurements: height in cm and weight in kg.
- Store age, activity level, and the selected sex-specific equation option when the user explicitly saves these estimation inputs. These fields are optional for users who enter targets manually.
- Require onboarding to be complete (targets, budget, at least the minimum My Foods described in FR-5, day structure, variety style) before the first plan can be generated. Onboarding is all-or-nothing: nothing is saved until the final step is submitted, and leaving onboarding before then discards the entered data. The final submission creates the account and all onboarding data together, or nothing.
- Allow every profile and preference field to be viewed and edited, with units and validation shown beside inputs.
- Persist settings across sessions and isolate each user's data.
- Do not overwrite saved profile data merely because the user edits a planning form; saving profile updates must be explicit.

### FR-2: Nutrition targets

- Offer a clear choice between manual targets and calorie estimation.
- Treat calories and macro targets as daily values.
- Require positive numeric values for calories and each macro in the manual flow; reject missing, nonnumeric, or negative values.
- Let the user enter calories, protein, and carbohydrates and derive fat, or enter all four. Use the approximate relationship `kcal = 4 × protein g + 4 × carbohydrate g + 9 × fat g`.
- If the user enters all four values and they differ from that relationship by more than 10% of the calorie target, require revision before generation.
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

- Explain why the equation option is requested. Do not infer it from a name or gender identity, and do not invent an alternative coefficient. Users who do not wish to select an option can use manual targets.
- Validate all inputs with Zod before calculation: finite positive height and weight, integer age within the supported range, and an allowed equation option. Document any additional supported measurement bounds before implementation.
- REE describes resting expenditure. Do not use it directly as the full-day target. Estimate maintenance calories as `REE × activity factor`, using an explicitly chosen activity level and a documented, versioned factor table.
- Activity factors are separate assumptions, not part of the Mifflin–St Jeor equation. Finalize their values before implementing maintenance estimation, and never assume a factor for a missing activity level.
- Default to maintenance estimation. Do not automatically apply weight-loss deficits or weight-gain surpluses. The user reviews and confirms the final daily target.
- The equation does not calculate protein, carbohydrates, or fat. Keep macro suggestions separate and editable.
- Keep full precision through calculations and round only displayed results. Persist the formula version, inputs, REE, the selected activity factor and its version, the maintenance estimate, and the confirmed target with the plan.
- Treat this as a general adult estimate. Pregnancy, breastfeeding, and condition-specific nutrition are outside scope.
- Reference calculation for verification: at 70 kg, 175 cm, and age 30, the male equation returns `1648.75 kcal/day` and the female equation returns `1482.75 kcal/day`, before any activity adjustment.

### FR-4: Weekly budget and cost

- Require a positive weekly food budget for one person and display its currency.
- Use one configured currency throughout the MVP. Do not perform currency conversion.
- Weekly is the only budget period in the MVP. Do not enforce a daily cap. Show the daily average (`weekly cost ÷ 7`) for information only. Days may cost different amounts.
- **Cost basis: food eaten.** Plan cost is the quantity of each food used across all planned servings × the user's price per unit. Label it as an estimate based on food eaten. Package rounding, store totals, and delivery charges are out of scope.
- Keep full precision during calculation and round only displayed values.
- The budget is a hard constraint. The unrounded weekly cost of a successful plan must not exceed it.
- If the budget cannot support a valid plan, explain the conflict (for example "~8.00 short for 180 g protein with your foods") and let the user adjust. Never raise the budget automatically.

### FR-5: My Foods

- Provide a seeded food reference with name, category (protein, carbohydrate, dairy, fat, fruit/vegetable, other), nutrition per 100 g or per unit, and the meal slots each food suits (for example breakfast, main meal, snack).
- Users add foods from the reference to My Foods and enter a price: a price for a stated quantity, converted to a price per 100 g or per unit.
- Users can add a custom food with name, category, nutrition per 100 g or per unit, suitable slots, and price.
- Prices are the user's own estimates. Store the date each price was entered.
- Require at least one protein-category food and one carbohydrate-category food before generation, and warn when the list looks too small for the chosen variety style.
- A food with missing nutrition or price cannot be used in a plan, and the application says so.
- Only foods in My Foods are used in generated plans.

### FR-6: Plan generation

- Each plan contains seven days. Each day follows the user's day structure: 3–6 meals plus an optional snack.
- A meal is a combination of My Foods with portions, typically one protein source with a carbohydrate source and optional extras. Meals use foods suited to their slot.
- **Tolerances (approximate by design):**
  - Calories and protein: within **±10%** of the daily target.
  - Carbohydrates and fat: within **±20%** of the daily target.
  - A day within all tolerances is marked as meeting its targets. A plan is successful when every day meets its targets and the weekly cost is within budget.
- **Practical portions:** quantities move in sensible steps (for example 25 g for meat and grains, ½ unit for bread or fruit, whole eggs) within per-food minimum and maximum amounts.
- **Variety style:**
  - *Meal-prep friendly:* reuse a small set of meals (about 2–3 per slot) across the week.
  - *Some variety:* rotate meals so no two consecutive days are identical, while still reusing the same foods.
- **Generation approach:** a deterministic, bounded heuristic (for example: choose foods per meal, then adjust portions step by step toward the targets). An exact optimizer is not required. Generation must stop within a fixed limit and return a clear result.
- Calculate all nutrition and cost on the server from My Foods data, and verify them independently before a plan is marked successful.
- If no valid plan is found, explain what is limiting it (budget, too few foods, conflicting targets) and suggest specific changes. Do not claim the constraints are mathematically impossible just because the search failed.
- Do not present an out-of-tolerance or over-budget plan as successful. A best-effort plan may be shown only if it is clearly labeled as not meeting its goals.

### FR-7: Optional LLM step

- When an LLM is configured, after a plan is generated and verified, send it the meals' foods and quantities to produce a short meal name and up to three preparation steps per meal.
- The LLM never changes foods, quantities, nutrition, or prices. The server ignores or rejects any LLM output that tries to.
- If no LLM is configured, or the call fails or times out, show the plan with generic meal labels and ingredient lists. Generation itself never depends on the LLM.
- Do not send account identity or body measurements to the LLM. Send only the food and quantity data needed for naming.

### FR-8: Swap a meal

- Users can swap any meal in a plan, saved or not.
- Offer alternatives for the same slot built from My Foods, ordered by how easily the day can be rebalanced.
- After a swap, adjust portions of the day's other meals to bring the day back within tolerance and keep the week within budget.
- If rebalancing fails, state the shortfall and let the user keep the swap (the day is marked out of tolerance) or cancel.
- Changes to a saved plan are saved explicitly, and the plan's totals are recalculated.

### FR-9: Grocery list

- Generate a grocery list from a plan: the total quantity of each food for the week, grouped by category, with the estimated cost of each line and a total.
- Quantities reflect food eaten (FR-4). Rounding to package sizes is out of scope.
- The list updates when meals are swapped.

### FR-10: Export to tracker

- Provide a copy-to-clipboard text export of the plan, day by day and meal by meal, with foods, quantities, and macros.
- The exact format, and whether an optional AI-assisted reformatting step is added, is an open decision (section 13). Direct integrations with tracker apps are out of scope.

### FR-11: Plan review and persistence

- Display the plan day by day, with each meal's foods, portions, macros, and cost.
- Show daily targets compared with actual nutrition, and the budget compared with the weekly cost.
- Allow saving and reopening plans.
- Store the targets, budget, currency, day structure, variety style, measurement snapshot if used, and estimation method version with each plan.
- Snapshot each meal's foods, quantities, nutrition, and prices, so later changes to My Foods do not alter saved totals.
- Allow full regeneration with current settings. A saved plan remains available until the user explicitly replaces or deletes it.

## 7. Main screens

| Screen | Purpose |
| --- | --- |
| Sign-in / registration | Access the user's account. |
| Onboarding wizard | Targets → budget → My Foods → day structure → variety style. |
| Profile and settings | Edit measurements, targets, budget, day structure, and variety style. |
| My Foods | Manage foods and prices. |
| Weekly plan | Seven days of meals, daily totals compared with targets, cost compared with budget, plus save, regenerate, and swap. |
| Meal details | Foods, portions, nutrition, cost, and preparation notes from the LLM when available. |
| Grocery list | Weekly quantities and costs, grouped by category. |
| Export | Copyable text for a tracker. |
| Saved plans | Reopen previous plans. |

Forms must preserve entered values after validation or generation errors and show loading, empty, success, and failure states.

## 8. Example

Inputs: 2600 kcal, 180 g protein, 200 g carbohydrates (fat derived as about 120 g), weekly budget 100.00, 4 meals per day, meal-prep friendly. My Foods: chicken breast, eggs, Greek yogurt, cottage cheese, bread, rice, quinoa, bananas, olive oil, cheese, peanut butter.

One generated day (illustrative values):

| Meal | Foods | kcal | P | C | F |
| --- | --- | --- | --- | --- | --- |
| Breakfast | 3 eggs, 2 slices bread, 250 g Greek yogurt, 30 g peanut butter | ~735 | 56 | 47 | 37 |
| Lunch | 175 g chicken, 100 g rice (dry), 15 g olive oil | ~770 | 60 | 79 | 22 |
| Snack | 200 g cottage cheese, 1 banana | ~305 | 25 | 34 | 9 |
| Dinner | 100 g chicken, 75 g quinoa (dry), 20 g olive oil, 40 g cheese | ~765 | 51 | 45 | 40 |
| **Day total** | | **~2,580** | **192** | **205** | **108** |

Calories, protein, and carbohydrates fall within tolerance. Fat at 108 g is about 10% under its derived target, inside the ±20% band. Day cost is about 13.00, and the weekly cost projection is about 92 of 100.

## 9. Proposed data model

| Entity | Key data |
| --- | --- |
| User | ID, account identity, authentication metadata. |
| Profile | User ID, display name, height, weight, age, activity level, equation option, onboarding status, updated time. |
| Preferences | User ID, daily targets, weekly budget, currency, meals per day (3–6), snack enabled, variety style. |
| FoodReference | ID, name, category, nutrition basis (per 100 g or per unit), nutrition values, suitable slots, portion step and limits. |
| UserFood | ID, user ID, optional FoodReference ID, custom name, nutrition, and slots when custom, price, price quantity, price date. |
| MealPlan | ID, owner ID, created time, input snapshot (targets, budget, structure, variety, method version), total cost, status (successful / best-effort). |
| PlannedMeal | Plan ID, day index, slot, optional LLM name and notes. |
| PlannedMealItem | Planned meal ID, food snapshot (name, nutrition, price), quantity. |

Calculations must use a consistent quantity basis. The seeded food reference is maintained as seed data, and no admin interface is required.

## 10. Quality requirements

- Validate inputs on the server as well as in the interface.
- Enforce ownership checks for every profile, food, and plan operation.
- Use established authentication mechanisms and never store plaintext passwords.
- Keep profile measurements and authentication secrets out of application logs and out of LLM requests.
- Make forms usable with a keyboard, associate labels with inputs, and communicate errors without relying only on color.
- Support desktop and mobile layouts.
- Proposed performance goal: generate a plan within 10 seconds, and rebalance a swap within 3 seconds, on a documented local setup with the seeded data.
- The full demo, including generation, swap, grocery list, and export, must work without any paid external service. Only the LLM step may use one.

## 11. Acceptance criteria

1. **Onboarding:** A new user cannot generate a plan until onboarding is complete. Leaving onboarding before the final step saves nothing, and a failed final submission leaves no partial account or data.
2. **Structure:** A generated plan has seven days, each with the chosen number of meals (3–6) plus a snack if enabled.
3. **Nutrition:** Recalculating nutrition from a saved plan's items matches the displayed totals to display rounding, and every day marked as meeting its targets is within the FR-6 tolerances.
4. **Budget:** A successful plan's unrounded weekly cost does not exceed the budget.
5. **My Foods only:** Every food in a plan comes from the user's My Foods.
6. **Variety:** Meal-prep friendly plans reuse a small set of meals per slot. Some-variety plans have no identical consecutive days.
7. **Estimation:** Given complete valid measurements, the method returns a reproducible estimate and editable macro suggestions.
8. **Swap:** After a successful swap, the day is back within tolerance and the week within budget. A failed rebalance states the shortfall.
9. **Grocery list:** Totals equal the sum of all planned items, and update after a swap.
10. **Export:** The text export contains every day, meal, food, and quantity in the plan.
11. **Without the LLM:** With no LLM configured, generation, swap, grocery list, and export all work.
12. **LLM safety:** LLM output never changes quantities, nutrition, or cost.
13. **Persistence:** A reopened saved plan keeps its meals, portions, targets, and costs even after My Foods prices or profile measurements change.
14. **Infeasible input:** A failed generation explains what is limiting it, suggests changes, and keeps inputs editable.
15. **Isolation:** One user cannot read or change another user's data.

## 12. Product decisions and rationale

| Decision | Alternatives considered | Why |
| --- | --- | --- |
| Weekly budget, no daily cap | Strict daily cap (weekly ÷ 7); budget per shopping trip | People shop weekly, and a daily cap makes plans fail unnecessarily. Per shopping trip can be added later as "budget per N days." |
| Cost based on food eaten | Cost of full packages bought | Simpler and needs no package data. Package rounding is a later improvement. |
| My Foods with the user's own prices | Curated recipe catalog with sample prices | Prices are realistic, preferences are built in, and the search space is small. This solves the actual problem: "plan with what I already buy." |
| Heuristic portion fitting, approximate tolerances | Exact optimization; strict ±10% on everything | Realistic portions matter more than exact numbers. Simpler to build and explain. |
| LLM optional, for naming and notes only | LLM writes the whole plan | LLMs are unreliable at arithmetic and price knowledge. Keeping numbers in code keeps the core promise verifiable and the demo free to run. |
| Required onboarding | Ask for settings on every plan | The planner needs foods and preferences up front. After onboarding, generating is one click. |

## 13. Open decisions

- Activity factor table and version for maintenance estimation.
- Default macro split for estimated targets.
- Configured currency for the MVP.
- Seeded food reference contents, portion steps, and limits.
- Export format and whether to add AI-assisted reformatting.
- Final tolerance values (±10% for calories and protein, ±20% for carbohydrates and fat, are proposed).
- LLM provider and model, if the optional step is enabled.

## 14. Out of scope for the MVP

- Production deployment, public launch, or commercial operation.
- Medical nutrition recommendations or guaranteed weight outcomes.
- Live grocery prices, store integrations, purchases, delivery, and package-size rounding.
- Household planning, multiple currencies, or currency conversion.
- Allergy-safe or therapeutic diet guarantees.
- LLM-generated quantities, nutrition, or prices.
- Direct tracker app integrations, barcode scanning, wearable integrations, and food logging.
- Budget periods other than weekly.

## 15. Implementation sequence

1. Confirm the open decisions in section 13 that block each step.
2. Accounts, profile, and the onboarding wizard.
3. Food reference seed data and My Foods management.
4. Targets (manual and estimated), budget, and preferences validation.
5. Plan generation with tolerance and budget checks.
6. Plan review, saving, and reopening.
7. Swap a meal with rebalancing.
8. Grocery list and text export.
9. Optional LLM step for meal names and preparation notes.
10. Verify the acceptance criteria using existing permitted tooling.
