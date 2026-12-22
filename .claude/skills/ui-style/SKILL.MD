---
name: ui-style
description: Styles UI in mealplanner-web with the color tokens from index.css. Use when creating, changing or restyling any page, component, layout or Tailwind class in mealplanner-web.
---

# UI style

`mealplanner-web/src/index.css` is the only source of colors. Read it before styling, and use the tokens defined there.

## Colors

- Use a token through its Tailwind class: `--color-surface` becomes `bg-surface`, `text-surface` or `border-surface`.
- Pick a token by its purpose, not by how it looks:
  - Page and cards: `background`, `surface`
  - Text: `foreground`, `muted-foreground`
  - Main actions: `primary`, `primary-strong`
  - Lines and fields: `divider`, `input`, `input-border`
  - Focus outline: `ring`
  - Feedback: `success`, `warning`, `danger`, `info`
  - Nutrition values: `kcal`, `protein`, `carbs`, `fat`
- Pair a background with its matching text: `bg-primary` with `text-primary-foreground`, `bg-danger-surface` with `text-danger`.
- If no token fits, use the closest Tailwind palette color and tell the user. Add a new token only when the color will be reused, with both a light and a dark value.

## Dark mode

Tokens switch to their dark values automatically. Don't add `dark:` classes for colors that come from tokens.

## Avoid the generic AI look

Don't put an icon inside a box or circle tinted with the icon's own color. Place the icon directly next to its text.

```tsx
// Good: plain icon
<WalletIcon aria-hidden="true" size={20} className="shrink-0 text-primary" />

// Bad: icon on a faded background of the same color
<div className="rounded-xl bg-primary/10 p-3">
    <WalletIcon aria-hidden="true" size={20} className="text-primary" />
</div>
```

The same goes for other default AI styling: badges with tinted text on a faded background of the same color, purple-blue gradients, glows, and a decorative icon on every heading or card. Add decoration only when it helps the user understand the content.

## Example

```tsx
// Good: tokens from index.css, works in light and dark mode
<section className="rounded-2xl bg-surface p-5 shadow-card">
    <h2 className="text-xl font-bold text-foreground">Weekly budget</h2>
    <p className="text-sm text-muted-foreground">₪88 left</p>
</section>

// Bad: hardcoded colors, breaks in dark mode
<section className="rounded-2xl bg-white p-5">
    <h2 className="text-xl font-bold text-[#022c22]">Weekly budget</h2>
    <p className="text-sm text-gray-500">₪88 left</p>
</section>
```

## Never

- Never write hex, `rgb()` or `oklch()` colors in a component.
- Never show meaning with color alone; add text or an icon.

## Done when

- Every color comes from a token in `index.css`, or you told the user why not
- Text is readable in both light and dark mode
