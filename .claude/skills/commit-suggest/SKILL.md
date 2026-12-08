---
name: commit-suggest
description: Look at the uncommitted changes, decide whether (and how) they should be committed, and suggest commit message(s). Use when the user asks "should I commit?", "suggest a commit message", "what should I name this commit", or types /commit-suggest, and after finishing a complete unit of work (short form). Suggests only; never commits.
---

# Commit suggester

Suggest **when** to commit and **what to name** the commit. Do not run `git commit`, `git add`, `git push`, or anything that changes the repo unless the user explicitly says so after seeing the suggestion.

## 1. Inspect the changes

Run (read-only):

```
git status --short
git diff --stat
git diff --cached --stat
git log --oneline -10
```

Always do this, every time — the name must cover everything that will be committed, not just the latest work. Keep it fast: read the full `git diff` only for files whose purpose isn't obvious from the name.

## 2. Decide whether to commit now

Say **commit now** when the changes form one complete, working unit, e.g.:

- a feature, page, endpoint, or component that works end to end
- a bug fix (with its test, if any)
- a refactor that is finished and leaves things working
- config / tooling / docs changes that stand on their own
- right before a risky change (big refactor, dependency switch, schema migration) — a safe point to return to

Say **wait** when:

- the code is half-done, doesn't compile, or tests/lint are known to fail
- a change in one place still needs its counterpart (e.g. API DTO changed but web client not updated yet)

When the diff covers two (or more) features, keep it as **one commit with a general name** that covers them all (e.g. `feat: add onboarding flow and weekly budget page`). Only propose splitting into groups of files if the user asks for separate commits.

Always flag files that should not be committed: `.env*`, credentials, `.idea/`, `node_modules/`, build output, `settings.local.json`. Suggest adding them to `.gitignore` if they show up as untracked.

## 3. Name the commit

Use Conventional Commits:

```
<type>(<scope>): <summary>
```

- **type**: `feat`, `fix`, `refactor`, `style` (formatting/CSS only), `docs`, `test`, `chore` (deps, config, tooling), `ci`, `build`, `perf`
- **scope**: `api` (mealplanner-api), `web` (mealplanner-web), or a feature name (`auth`, `planner`, `foods`, `budget`, `onboarding`). Omit it when the changes span both `api` and `web`.
- **summary**: imperative, lowercase, no trailing period, ≤ 72 chars. Say *what changed*, not "updates" or "changes" or "wip".
- Add a short body (bullet list) only when the why isn't obvious or the commit touches several areas.
- Mark breaking changes with `!` (e.g. `refactor(api)!: ...`) and a `BREAKING CHANGE:` line.

Good: `feat(web): add weekly budget step to onboarding`, `fix(auth): keep session after page refresh`, `chore(api): switch persistence to prisma 7`
Bad: `nest`, `changes`, `fixed stuff`, `wip`

## 4. Output format

**Short form** (automatic suggestion at the end of a unit of work): still do step 1, then give one line on why it's a good point to commit, the message in its own `bash` block, and any files to flag. Nothing more.

**Full form** (user asked, or /commit-suggest). Keep it short:

```
**Verdict:** commit now | wait
**Why:** one line

**Commit** — files: a, b, c, d

**Don't commit:** .idea/ (add to .gitignore)
```

Always put the commit message alone in its own fenced `bash` block (just the message, no `git commit -m`, no quotes) so the user can copy it in one click:

```bash
feat: ...
```

Then give the ready-to-run commands in a `powershell` block (`git add <files>` then `git commit -m "..."`) and ask whether the user wants you to run them.
