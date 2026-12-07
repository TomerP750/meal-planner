# Git commit suggestions

- After finishing a complete unit of work (a feature, fix, refactor, or config/docs change that works on its own), end the reply with a commit suggestion: a one-line reason it's a good point to commit, plus a Conventional Commits message, e.g. `feat(web): add weekly budget step to onboarding`.
- Always put the suggested commit message alone in its own fenced code block (tagged `bash`), just the message, no `git commit -m` and no quotes, so the user can copy it in one click. Never give it only inline.
- Every time you suggest a commit, first run a quick `git status --short` and `git diff --stat` (staged and unstaged) so the name covers everything that will actually be committed, not just what you changed this turn. Read the full `git diff` only for files whose purpose isn't clear from the name. Keep this fast.
- If the changes cover two (or more) features, suggest one commit with a general name that covers them all, e.g. `feat: add onboarding flow and weekly budget page` or `feat(web): onboarding and budget pages`. Don't split into separate commits unless the user asks.
- Don't suggest a commit while work is half-done or known to be broken.
- Message format: `<type>(<scope>): <imperative summary>` — types `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`, `ci`, `build`, `perf`; scopes `api`, `web`, or a feature name (`auth`, `planner`, `foods`, `budget`, `onboarding`). Drop the scope when changes span both `api` and `web`. Lowercase, no period, ≤ 72 chars. Never vague names like `changes`, `wip`, `nest`.
- Flag files that shouldn't be committed (`.env*`, `.idea/`, `settings.local.json`, build output).
- Suggest only. Never run `git add`, `git commit`, or `git push` unless the user explicitly asks.
- For a full review of the current changes, use the `/commit-suggest` skill.
