---
name: write-tests
description: Use when writing, adding or fixing tests, or when a new feature needs tests.
---

## Style
- Name every test: should [result] when [situation]
- Use AAA, with a blank line between the parts
- Test one behavior per test
- Start the name of a mocked repository with `mock`: `mockMealPlansRepository`, not `mealPlansRepository`

## Example
```js
it('should show an error when login fails', async () => {
  // Arrange
  mockLogin.mockRejectedValue(new Error('Wrong password'));
  render(<LoginForm />);

  // Act
  await userEvent.click(screen.getByRole('button', { name: /log in/i }));

  // Assert
  expect(await screen.findByText('Wrong password')).toBeInTheDocument();
});
```

## What to test
- Success: it works
- Bad input: empty or wrong values
- Not allowed: no login, or another user's data

## Check that the tests can fail
After writing the tests:
1. Run them. They must all pass before you go on.
2. Back up each source file you will break to the scratchpad. Never restore with `git checkout` or `git restore`: they also delete uncommitted work.
3. Break the logic of each function the new tests cover, one break at a time: remove a check, change `>=` to `>`, skip a save. Run only the related test file after each break.
4. A test must fail because of the break, not because of a syntax or import error. If every test still passes, restore the file, then add or fix a test and try that break again.
5. Restore the file after each break. At the end, confirm it is identical to the backup and run all the tests again.
6. Report what you broke, which test caught it, and anything the tests can't catch.

## Never
- Never change or delete a test just to make it pass
- Never call the real API; mock it
- Never leave broken code behind, even if a run is interrupted

## Done when
- You ran the tests and they all pass
- Each function's tests failed when you broke its logic
- The source files are restored