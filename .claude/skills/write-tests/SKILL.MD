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

## Never
- Never change or delete a test just to make it pass
- Never call the real API; mock it

## Done when
- You ran the tests and they all pass