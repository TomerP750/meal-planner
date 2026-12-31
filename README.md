# Meal Planner

> **Status: 🚧 In progress.** You can sign up, generate a week of meals with an LLM, regenerate it, swap and rate meals, and tick them as eaten. The app is not deployed yet. See [Where it stands](#where-it-stands).

A web app that turns your daily calorie and macro targets, plus a weekly food budget, into a 7-day meal plan you can actually cook. When your targets change, you generate a new plan.

![Dashboard: a planned week with its cost against the budget, the daily targets and each day's calories](docs/screenshots/Dashboard.png)

## Screenshots

**A day's menu:** every portion, calorie and price is calculated by the server. Swap a meal, copy it as text, tick it as eaten, or rate it.

![Today's menu with portions, macros, prices and the swap, copy, eaten and rating buttons](docs/screenshots/Dashboard_Bottom.png)

| Sign-up wizard | Favorite and avoided foods |
| --- | --- |
| ![Sign-up step 3 of 6: goal and daily targets](docs/screenshots/SignUp.png) | ![My foods page with a list of favorite foods](docs/screenshots/My_Foods.png) |
| **Planner settings** | **On a phone** |
| ![Planner settings: goal and daily targets](docs/screenshots/settings.png) | <img src="docs/screenshots/responsive.png" alt="Dashboard at phone width with bottom navigation" width="260"> |

---

## Why I'm building this

I track my nutrition with a macro app that adjusts my calorie and macro targets as my weight and intake change. The tracking side works well. The weak spot is the gap between **"here are your numbers for this week"** and **"so what do I eat?"**

The app tells me *what* to hit but doesn't plan meals for me. Every time my targets moved, I redid the same mental math: which meals, what portions, does this fit my budget, and will I still hit protein by Thursday? A static meal plan goes stale the moment the targets change, and generic meal-plan generators don't know my targets or my budget.

So the problem isn't "I need recipes." It is:

> **Targets change often. The plan needs to be cheap to regenerate and grounded in real numbers.**

## Product decisions (and why)

| Decision | Reasoning |
| --- | --- |
| **Targets are an input, not something the app owns** | My tracking app already handles adaptive targets well. You enter this week's numbers, or estimate them (Mifflin–St Jeor × activity factor) if you don't have any yet. |
| **The LLM writes the meals, the server owns the numbers** | An LLM is good at proposing meals people would actually eat, and bad at arithmetic. It returns only catalog food ids and rough quantities; the server rejects foods it didn't offer, scales each meal to its calorie share, rounds portions to sensible steps, and calculates every calorie, macro and price itself. |
| **The budget is a promise, checked by code** | If a generated week costs more than the weekly budget, the LLM is asked again and told what the last week cost, at most twice. If it's still over, nothing is saved and the user is told why. The budget is never raised for them. |
| **Swap one meal, keep the rest** | Swap writes one new meal for that mealtime, sized to the calories of the meal it replaces. Regenerate replaces the week but keeps every meal already ticked as eaten. |
| **Plans learn from simple feedback** | Users mark favorite foods and like or dislike meals. The next generate, regenerate or swap prompt includes both, so the LLM leans toward what they enjoy and is told not to repeat what they disliked. |
| **Saved plans are snapshots** | Each planned item copies the food's nutrition and price, so last week's plan keeps its totals even after the catalog or prices change. Totals are calculated from the items, never stored twice. |
| **Money is never a float** | Prices are `Decimal` in Postgres and travel as decimal strings (`"350.50"`), so costs add up exactly. |
| **Your entries are never changed for you** | If your calories and macros don't line up (`4P + 4C + 9F` is off by more than 10%), the API rejects them with a clear message. It doesn't "correct" your numbers. |
| **Onboarding is all or nothing** | Sign-up creates the account, body measurements and planner settings in one transaction. A failed sign-up leaves no half-made account. |
| **Clear about limits** | Estimates are labelled as estimates, with the method version saved. No medical claims. |

The full spec is in [`PRD.md`](PRD.md), and what's built and left is tracked in [`docs/backend-roadmap.md`](docs/backend-roadmap.md).

## How a week is generated

1. The server loads the user's planner settings and the catalog foods they can eat (their diet, minus avoided allergens and foods).
2. It builds a Zod answer schema **for this request**: food ids and mealtimes become enums, so the LLM (OpenAI GPT-6 Luna through `@nestjs/ai`, with structured output) can only name foods it was offered, and must write exactly 2 or 4 meals per mealtime.
3. The LLM writes a few meal templates per mealtime: a dish name, food ids and rough quantities. No nutrition, no prices.
4. The server scales each meal by one factor to its share of the daily calories, rounds every quantity to the food's portion step, and keeps it between the food's minimum and maximum.
5. It rotates the templates over the 7 days, copies each food's nutrition and price into the plan (a snapshot), and adds up the week's cost as an exact decimal.
6. Over budget? It asks again with the last week's cost in the prompt, at most twice, then answers 422. Within budget, it stores the plan as a draft.

## Engineering highlights

**Authentication and security**
- Short-lived JWT access tokens (15 min) kept in memory in the browser, plus rotating refresh tokens in an `httpOnly`, `Secure`, `SameSite=Strict` cookie scoped to `/api/auth`.
- Refresh tokens live in **Redis** through a custom store. An atomic **`HSETNX`** marks a token as used, so if a stolen token is replayed, only one request wins and the whole sign-in family is revoked. Redis `MULTI` transactions keep multi-key writes all-or-nothing. Only a SHA-256 hash of each token is stored.
- When the access token expires, the web app refreshes it and retries the failed request once. Requests that fail together share one refresh, because using a refresh token twice would revoke the session.
- Sign-out ends one device; other devices stay signed in.
- No account enumeration: wrong password and unknown email answer the same 401 (with a dummy hash check, so timing matches too), sign-out always answers 204, and another user's plan answers 404, not 403.
- Three rate limiters: per IP, per email + IP on sign-in and sign-up, and per user on the routes that call the paid LLM (`@LlmRateLimit()`, 2 requests per hour per route).
- Passwords are hashed; repository reads omit `passwordHash` by default.
- Profile photos: up to 2 MB, and the server reads the type from the file's first bytes instead of trusting the browser. Each user has one file, so a new photo replaces the old one, and deleting the account deletes it.

**Architecture**
- npm workspaces monorepo: `mealplanner-api` (NestJS), `mealplanner-web` (React), and **`@mealplanner/shared`**, one set of Zod schemas and types that both the API boundary and the web forms validate with.
- NestJS modules per feature, with controller → service → repository layers and dependency injection.
- One global validation pipe checks every request body, query and route param against its shared Zod schema, so invalid input answers 400 before it reaches a service.
- A global exception filter turns known Prisma errors into 404 / 409 without leaking database details, and another turns LLM failures into 503 / 502 without leaking the provider's error or the API key.
- The dashboard makes one request per week. A mapper turns the shared `MealPlanDto` into the dashboard's view types once, and each component gets only its slice. Weeks are keyed by their Sunday, worked out from the user's local date with shared helpers, so the browser and the server never disagree on which week it is.
- Environment variables are validated with Zod at startup, so the API refuses to start with a missing or weak config.

**Domain logic**
- Calorie estimate as pure, unit-tested functions: Mifflin–St Jeor resting energy × a versioned activity factor table, with default macros that add up to the target exactly.
- Plan totals per item, meal, day and week calculated from the snapshots, with exact decimal cost.
- Portion sizing and the week layout as pure functions: one scale factor per meal, round to the portion step, clamp to the food's limits, rotate templates over the week.
- A swap can't overwrite a meal the user ticks as eaten while the LLM is answering: the write only replaces a meal that is still not eaten, in one statement, and answers 409 otherwise.

**Testing**
- End-to-end tests (Supertest) against real Postgres and Redis: cookie flags, refresh rotation, token reuse revoking the whole sign-in, per-device sign-out, 429 after repeated failed sign-ins, and the raw token never reaching Redis.
- 110 unit tests on Vitest (Nest 12 ships only as ES modules), for services, controllers, schemas and the calorie formula, checked against the reference values in the spec.
- The LLM is tested with `@nestjs/ai`'s fake model: no network, no API key. The tests queue its answers and check the prompts it received, so they cover rounding, portion limits, the week rotation, the budget retry and the 422, regenerate keeping eaten meals, and swap sizing.
- The end-to-end tests run on Vitest too, with their own database. They refuse to start on any database whose name doesn't end in `_test`, and use fake OpenAI and Supabase keys.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, React Hook Form, React Router, Axios |
| Backend | NestJS, TypeScript, Zod validation, JWT auth, `@nestjs/throttler` |
| LLM | OpenAI GPT-6 Luna through `@nestjs/ai` and `@ai-sdk/openai`, structured output with per-request Zod schemas |
| Data | PostgreSQL via Prisma 7, Redis (ioredis) for refresh tokens |
| File storage | Supabase Storage for profile photos, through `@nestjs/storage` and its S3-compatible API |
| Shared | `@mealplanner/shared`: Zod schemas, DTO types, pure nutrition helpers |
| Testing | Vitest (unit and e2e), `@nestjs/ai` fake model, Supertest |

The database diagram is in [`docs/database-relations.png`](docs/database-relations.png).

### Dashboard data flow

One request per week; `toDashboardData` maps the shared `MealPlanDto` to the web's view types, and each component gets only its slice.

![Dashboard data flow: the week's MealPlanDto, mapped by toDashboardData, feeds each dashboard component](docs/dashboard-data-flow.png)

```
meal-planner/
├── mealplanner-api/     # NestJS API, one module per feature
│   ├── prisma/          # schema (split by domain), migrations, seed
│   ├── src/modules/     # auth, users, body-measurements, planner-settings, foods, meal-plans
│   └── test/            # end-to-end tests
├── mealplanner-web/     # React app, organised by feature (auth, planner, settings, dashboard, …)
├── packages/shared/     # @mealplanner/shared: the API contract both apps use
├── docs/                # diagrams, roadmap, onboarding flow, deployment plan
└── PRD.md               # product requirements
```

## API

All routes are under `/api` and need a signed-in user unless marked public.

| Area | Routes |
| --- | --- |
| Auth | `POST auth/sign-up`, `auth/sign-in`, `auth/refresh`, `auth/sign-out` (public) |
| Account | `GET` / `PATCH` / `DELETE users/me`, `POST users/me/password`, `POST users/me/avatar` (form-data field `avatar`, JPG or PNG up to 2 MB) |
| Body measurements | `GET` / `PATCH body-measurements` |
| Planner settings | `GET` / `PATCH planner/settings`, `POST` / `DELETE planner/settings/favorite-foods/:catalogFoodId`, `POST planner/settings/estimate-targets` (public) |
| Food catalog | `GET planner/foods/catalog` (public, optional diet filter) |
| Meal plans | `GET planner/meal-plans/week/:weekStartDate` (`{ mealPlan: null }` when the week has none), `GET` / `DELETE planner/meal-plans/:id`, `POST :id/save`, `POST :id/meals/:mealId/toggle-consumed`, `POST :id/meals/:mealId/rate` (like or dislike) |
| Meal plans, by LLM (rate limited) | `POST planner/meal-plans` (generate a draft for a week; 409 if it has a plan), `POST :id/regenerate` (keeps eaten meals), `POST :id/meals/:mealId/swap` (409 for an eaten meal); 422 when no plan within budget is found |

## Where it stands

| Area | Status |
| --- | --- |
| Product spec, data model, architecture | ✅ Done |
| Auth: sign-up, sign-in, refresh rotation, sign-out | ✅ API, web and e2e tests |
| Account, body measurements, planner settings | ✅ API and settings screens |
| Profile photo upload | ✅ API, web and unit tests |
| Sign-up wizard (account → body → goal → eating style → foods to avoid → budget) | ✅ Connected to the API |
| Calorie and macro estimate | ✅ API and wizard |
| Food catalog (40 seeded foods with allergens, diet types, prices) | ✅ |
| Dashboard (week by week, today's menu, meal budget, eaten checkbox, copy as text) | ✅ Connected to the API |
| Plan generation by LLM, regenerate, weekly budget check | ✅ API, web and unit tests |
| Swap a meal by LLM | ✅ API, web and unit tests |
| Favorite foods and meal ratings, used in the LLM prompts | ✅ API and web |
| Save and delete a plan | ⬜ After the MVP (the API supports both, no buttons in the web app) |
| Saved plans list | ⬜ After the MVP (past weeks open from the dashboard) |
| Automatic weekly generation | ⬜ After the MVP |
| Recipes, grocery list | ⬜ Postponed (placeholder pages) |
| Docker Compose for a one-command local run | ✅ (needs an OpenAI API key, see below) |
| CI (GitHub Actions: API tests, web lint, builds, Docker image) | ✅ Started by hand |
| Deployment | ⬜ Planned in [`docs/deployment-plan.md`](docs/deployment-plan.md); the deploy workflow is a skeleton |

### Next up

1. Check the acceptance criteria in the PRD against the running app.
2. Deploy, then automatic weekly generation.

## Run with Docker

The quickest way to try it. Requires Docker and an OpenAI API key.

Create a `.env` file in the repo root (it is git-ignored) with your key:

```bash
OPENAI_API_KEY=your-openai-api-key
```

Then start everything:

```bash
docker compose up --build
```

Then open **http://localhost:5173** and sign in with the demo account **`userOne@example.com`** / **`12345678`**, which comes with a sample week plan. Or create your own account.

- Starts Postgres, Redis, the API (port 3000) and the web app (port 5173). Postgres and Redis are reachable only by the API, so nothing clashes with databases you already run.
- On every start the API applies migrations and seeds the food catalog and the demo account (both safe to rerun).
- `OPENAI_API_KEY` is required: without it, Compose stops with a message saying so. Everything else has demo-only defaults, which the same root `.env` can override (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `JWT_SECRET`).
- Uploading a profile photo and deleting an account need real Supabase settings in that `.env`: the four `SUPABASE_BUCKET_…` variables and `AVATARS_PUBLIC_URL` from the table below. Everything else works without them.
- `docker compose down` stops it; `docker compose down -v` also deletes the data.

## Running locally

Requires Node.js, PostgreSQL and Redis.

```bash
npm install                          # from the repo root (npm workspaces)
npm run build -w @mealplanner/shared # the API reads the shared package's compiled output
npm run migrate -w mealplanner-api   # apply migrations and generate the Prisma client
npm run seed -w mealplanner-api      # food catalog, the demo user and a local dev user
npm run start:dev -w mealplanner-api
npm run dev -w mealplanner-web
```

The API reads `mealplanner-api/.env.development` (and `.env.test` for tests), validated at startup:

| Variable | Example |
| --- | --- |
| `DATABASE_URL` | `postgresql://user:password@localhost:5432/mealplanner` |
| `REDIS_URL` | `redis://localhost:6379` |
| `JWT_SECRET` | at least 32 characters (`openssl rand -base64 32`) |
| `WEB_ORIGIN` | `http://localhost:5173` (default) |
| `OPENAI_API_KEY` | your OpenAI API key, for generate, regenerate and swap (required at startup; never logged) |
| `SUPABASE_BUCKET_ENDPOINT` | `https://<project-ref>.storage.supabase.co/storage/v1/s3` |
| `SUPABASE_BUCKET_REGION` | `eu-west-1` (your Supabase project's region) |
| `SUPABASE_BUCKET_ACCESS_KEY_ID` | from an S3 access key created in Supabase's Storage settings |
| `SUPABASE_BUCKET_SECRET_ACCESS_KEY` | from the same access key (never logged) |
| `AVATARS_PUBLIC_URL` | `https://<project-ref>.supabase.co/storage/v1/object/public/avatars` |
| `PORT` | `3000` (default) |

All five Supabase settings are required at startup. The bucket must be named `avatars` and be public, with a 2 MB file limit and only `image/jpeg` and `image/png` allowed.

Tests: `npm run test -w mealplanner-api` (unit, Vitest, no database or API key needed) and `npm run test:e2e -w mealplanner-api` (needs the test database and Redis; run `npm run migrate:test -w mealplanner-api` first, and after every new migration).

## Later, maybe

Ideas parked outside the MVP on purpose:

- My Recipes: your own recipes, for users who plan without a budget.
- Grocery list with "in cart" ticks.
- Feedback on a finished week's plan.

## Disclaimer

This is a personal/portfolio project. Calorie estimates, nutrition values and prices are approximations for general meal planning, not medical or dietary advice.
