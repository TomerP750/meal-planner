# Pre-approved commands (exception to CLAUDE.md)

The user has given standing permission (2026-12-13) to run these builds **after every change**, without asking first, to confirm the change compiles. Everything else in `CLAUDE.md` still applies: installs, deploys, publishing, and any other command still need explicit permission each time.

## Allowed: build what changed

Run from the repo root, only for the packages whose files changed in that step:

- `packages/shared` changed: `npm run build -w @mealplanner/shared` (rebuilds `dist/`, which the API reads). Run this first when the API also changed.
- `mealplanner-api` changed: `npm run build -w mealplanner-api`
- `mealplanner-web` changed: `npm run build -w mealplanner-web`

## Conditions

- Use exactly these forms, with no extra flags and no chaining with other commands.
- After each build, report whether it passed. If it failed, show the errors and fix them (or explain them) before moving on. Never claim a build passed without running it.
- If a build fails because of a missing dependency, do not install it; report it and ask.
- Builds only. `npm install`, `npx` of other tools, Prisma migrations, Docker, and deploys still need explicit permission each time.
