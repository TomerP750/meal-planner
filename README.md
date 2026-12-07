# Meal Planner

> **Status: 🚧 In progress.** The product spec, architecture and plan-setup UI are under way. The plan generator and API are not built yet. See [Where it stands](#where-it-stands).

A web app that turns your daily calorie and macro targets, plus a weekly food budget, into a 7-day meal plan you can actually cook. When your targets change, you generate a new plan in seconds.

---

## Why I'm building this

I track my nutrition with a macro app that adjusts my calorie and macro targets as my weight and intake change. The tracking side works well. The weak spot is the gap between **"here are your numbers for this week"** and **"so what do I eat?"**

The app tells me *what* to hit but doesn't plan meals for me. Every time my targets moved, I ended up redoing the same mental math: which meals, what portions, does this fit my budget, and will I still hit protein by Thursday? A static meal plan goes stale the moment the targets change, and generic meal-plan generators don't know my targets or my budget.

So the problem isn't "I need recipes." It is:

> **Targets change often. The plan needs to be cheap to regenerate, honest about trade-offs, and grounded in real numbers.**

That idea drives most of the design decisions below.

## Product decisions (and why)

| Decision | Reasoning |
| --- | --- |
| **Targets are an input, not something the app owns** | My tracking app already handles adaptive targets well. I don't want to rebuild it. You can paste in this week's numbers, or estimate them (Mifflin–St Jeor × activity factor) if you don't have any yet. |
| **Regenerating is the main flow** | New targets → new plan in one step. Saved plans keep a **snapshot** of the targets, prices and portions they were built from, so last week's plan stays correct even after the inputs change. |
| **Budget is a hard constraint** | A plan that hits your macros but costs twice your budget isn't a plan. An over-budget result is never labelled a success. |
| **Honest failure over a fake plan** | If the catalog can't meet your targets within ±10% and your budget, the app says so and explains which constraint is the problem. It never quietly returns a plan that doesn't fit. |
| **Deterministic math, not LLM-generated meals** | Calorie and macro numbers have to add up exactly. Plans are built by a bounded search over a curated recipe catalog with known nutrition and prices, and all calculation runs on the server. AI could help later with explanations or swaps, but it isn't the source of the numbers. |
| **Practical portions** | Half-serving steps between 0.5× and 2×. Nobody wants to weigh out 1.37 servings of chili. |
| **Your entries are never changed for you** | If your calories and macros don't line up (`4P + 4C + 9F` is off by more than 10%), the app warns you and asks you to fix them. It doesn't "correct" your numbers. |
| **Clear about limits** | Estimates are labelled as estimates. No medical claims, and no guessing missing body measurements. |

The full spec, including requirements, acceptance criteria and what's out of scope, is in [`PRD.md`](PRD.md).

## How it works (planned)

```
Targets (manual or estimated) ─┐
Weekly budget ─────────────────┼──▶ Bounded search over recipe catalog ──▶ 7 days × 3 meals
Recipe catalog + unit prices ──┘         (±10% per day, ≤ budget)            daily totals vs target
                                                                              weekly cost vs budget
                                                                              saved as a snapshot
```

1. **Targets**: enter kcal / protein / carbs / fat, or estimate them from your saved profile.
2. **Budget**: enter a weekly amount in one configured currency.
3. **Review**: see the 7-day plan, target vs. actual for each day, and the estimated cost. Save it, or regenerate.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, React Hook Form, React Router |
| Backend | NestJS 11, TypeScript, Zod validation |
| Data | PostgreSQL via Prisma 7 |
| Infra | Docker / docker-compose (scaffolded) |

The architecture diagram is in [`docs/mealplanner-architecture.drawio.png`](docs/mealplanner-architecture.drawio.png).

```
meal-planner/
├── mealplanner-web/   # React app, organised by feature (auth, planner, recipes, …)
├── mealplanner-api/   # NestJS API, one module per domain entity
├── docs/              # Architecture diagram
└── PRD.md             # Product requirements
```

## Where it stands

| Area | Status |
| --- | --- |
| Product spec (PRD) | ✅ Drafted: requirements, acceptance criteria, scope |
| Architecture & domain model | ✅ Designed: users, body measurements, nutrition targets, foods, recipes, meal items, daily/weekly plans |
| Auth screens (sign in / sign up / reset) | ✅ UI built |
| App shell (layout, navbar, routing, loading/404) | ✅ Built |
| Plan setup, step 1: Targets | 🟡 UI built: manual/estimate mode picker, measurements form, input validation. Uses placeholder data until the API exists |
| Plan setup, steps 2–3: Budget, Review | ⬜ Not started |
| API modules (NestJS) | 🟡 Scaffolded: entities, DTOs and services are still stubs |
| Prisma schema & seed catalog | ⬜ Not started |
| Calorie estimation endpoint | ⬜ Not started |
| Plan generator (constraint search) | ⬜ Not started. This is the core of the product |
| Save / reopen plans | ⬜ Not started |
| docker-compose | 🟡 Skeleton only |

### Next up

1. Settle the open product decisions: the activity-factor table, the default macro split and the sample catalog.
2. Prisma schema, seed recipes with illustrative prices, and auth.
3. Estimation endpoint, then connect the Targets step to real data.
4. Plan generator with clear infeasibility messages.
5. Review screen, then save and reopen plans.

## Later, maybe

Ideas parked outside the MVP on purpose:

- **Importing targets** directly from a tracking app instead of typing them in each week.
- Swapping a single meal without regenerating the whole week.
- Grocery list export.
- Variety preferences and excluded ingredients.

## Disclaimer

This is a personal/portfolio project. Calorie estimates, nutrition values and prices are approximations for general meal planning, not medical or dietary advice.
