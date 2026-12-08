# Pre-approved commands (exception to CLAUDE.md)

The user has given standing permission to run **only** the commands below, without asking first. Everything else in `CLAUDE.md` still applies: any other build, install, deploy, or publish command needs explicit permission each time.

## Allowed

Run from `mealplanner-api/` (where `prisma.config.ts` lives):

- `npx prisma migrate dev --name <snake_case_name>` — create and apply a migration to the **local dev** database after changing files in `prisma/schema/`. Always pass `--name` describing the change (e.g. `add_planner_settings`).
- `npx prisma generate` — regenerate the Prisma client in `src/generated/prisma` after schema changes (migrate dev usually does this too).

Run from the repo root:

- `npm run build -w @mealplanner/shared` — rebuild `packages/shared/dist` after changing shared schemas, so the API sees the changes.

## Conditions

- Run them only when the work calls for it (schema or shared-package changes), not by habit.
- Use exactly these forms. No extra flags that change behaviour (`--force`, `--skip-generate`, `--create-only` is fine only if the user asks), no chaining with other commands.
- Never run anything that resets or drops data: `prisma migrate reset`, `prisma db push --force-reset`, `prisma migrate deploy`, `prisma db execute`. If `migrate dev` says it needs to reset the database or detects drift, **stop and ask the user** instead of accepting.
- If a command fails because of a missing dependency, do not install it; report it and ask.
- Report what ran and its result (migration name created, client generated, build passed or failed).

## Not covered

- `npm run build` for the API or web apps, `npm install`, `npx` of any other tool, Docker, deploys: still ask first.
