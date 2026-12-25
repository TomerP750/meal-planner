# Clean code

Applies to every package: `mealplanner-api`, `mealplanner-web`, and `packages/shared`. App-specific details live in `backend.md` and `frontend.md`.

## Naming

- Give every variable, function, class, file, and test a name that says what it holds or does. A reader should not need to open the body to know its purpose.
- Functions are verbs (`calculateDailyCalories`, `findUserByEmail`); booleans read as questions (`isVerified`, `hasReachedBudget`); collections are plural (`meals`, `foodIds`).
- A name answers "does what, on what?". If a reader can still ask "total what?" or "which item?", add the missing word.
  - Functions: action + what it works on + result (`calculateMealItemCost`, not `calculateCost` or `calculateItem`).
  - Variables: say what the value is of (`totalMealsCost`, not `total`; `mealItem`, not `item`).
  - `reduce` callbacks: `currentTotal<What>` for the running total and `next<What>` for the next element (`currentTotalCost`, `nextMealItem`), never `acc`, `sum` or `next` alone.
  - Use the same word for the same thing everywhere: a function that returns `NutritionValues` says `NutritionValues`, not `Totals`.
- Store a multi-line `reduce` or a long chain in a named variable before returning it, so its name explains the result.
- No unclear abbreviations or single letters, except short loop indexes and well-known terms (`id`, `url`, `kcal`).
- Keep units in names when a value has one and the type does not say it (`priceInCents`, `weightGrams`, `timeoutMs`).
- Test names describe the behavior and the condition: `it('rejects a plan whose cost exceeds the weekly budget')`, not `it('works')` or `it('test 2')`. `describe` blocks name the unit under test.

## Functions

- One function, one responsibility. If it is long, nests deeply, or needs comments to separate its steps, split it into small, well-named functions.
- Prefer early returns over nested `if`/`else`.
- Keep parameter lists short. Past three parameters, pass one typed object.
- Avoid boolean flag parameters that switch behavior; write two functions instead.
- Prefer pure functions for calculations; keep side effects (database, network, storage) explicit and at the edges.

## Layers and responsibilities

- Put each piece of logic in the layer that owns it, and never in another one.
  - API: controllers handle HTTP only (routing, validation pipes, status codes); services hold business logic; repositories handle persistence. See `backend.md`.
  - Web: components render UI; hooks hold stateful UI logic; `api/` services make HTTP calls; contexts hold shared state. See `frontend.md`.
  - Shared: contract schemas, types, and pure helpers only. See `shared-types.md`.
- A layer calls only the layer below it. Do not skip layers (a controller calling a repository) or reach upward.

## SOLID, where it helps

- Apply SOLID when it removes a real problem, not by default.
  - **Single responsibility**: a class or module has one reason to change.
  - **Open/closed**: add new behavior (for example a new planner strategy) by adding code, not by growing `switch` statements.
  - **Liskov substitution**: an implementation of an interface must honor its whole contract.
  - **Interface segregation**: depend on small, focused interfaces, not large ones with unused methods.
  - **Dependency inversion**: depend on injected abstractions (NestJS DI), not on concrete classes created inside the consumer.
- Do not add interfaces, factories, or layers that have only one use and no concrete need (see the MVP-first scope in `PRD.md`).

## Documentation and comments

- Write a doc comment (TSDoc `/** ... */`) only above important functions: public service methods, non-obvious business rules and calculations, and shared helpers. Explain what it does, its inputs, its result, and any thrown errors when they are not obvious.
- Do not document self-explanatory code. A clear name is better than a comment.
- Comments explain *why*, not *what*. Remove commented-out code and stale comments.

## General

- Don't repeat yourself: reuse an existing helper before writing a new one; extract logic once it is duplicated.
- No magic numbers or strings. Use named constants or shared enums.
- Keep types strict. No `any` without a written reason; never use non-null assertions to hide a possible `null`.
- Handle errors explicitly. Never swallow an error or return success when an operation failed.
- Delete dead code, unused imports, and unused variables instead of leaving them.
- Keep files focused. When a file mixes several concerns or grows hard to navigate, split it by responsibility.
- Leave code cleaner than you found it, but keep unrelated refactors out of the change you are making.
