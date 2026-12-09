---
name: react-context
description: How to write a React context in mealplanner-web — the context, its provider and its consumer hook all live in ONE file under the feature's context/ folder, provider and hook at the bottom; the value is just a state variable plus the functions that change it. Use whenever creating, moving or refactoring a React context, provider, or useX hook that reads a context in mealplanner-web.
---

# React context: one small file per context

A context, its provider and its consumer hook live together in one file. Do not split them into `XContext.ts`, `XProvider.tsx` and `hooks/useX.ts`.

## Where

- `mealplanner-web/src/features/<feature>/context/<Name>Context.tsx` (`.tsx`, because the provider renders JSX).
- App-wide contexts follow the same shape. Compose several providers in `app/providers/`, but the implementations stay in their feature's file.

## Keep it simple

- The provider holds a `useState`. The context value is that state plus the functions that change it. Nothing else.
- No `useMemo` or `useCallback` on the value by default. Add them only for a measured performance problem.
- No drafts, caching, or persistence unless the product requires it. When the user leaves, state resets.
- **Form values do not go in a custom context.** For a form split across components or steps (such as a wizard), use React Hook Form's `FormProvider` with one `useForm`, and read it with `useFormContext` / `useFormState`. A custom context holds only UI state, such as the current step.

## File order

1. Imports.
2. The value type.
3. The context object, **not exported**, created with `null` as its default.
4. The provider (exported).
5. The consumer hook (exported), at the very bottom.

## Template

```tsx
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

type StepContextValue = {
    step: number;
    nextStep: () => void;
    prevStep: () => void;
};

const StepContext = createContext<StepContextValue | null>(null);

export function StepProvider({ children }: { children: ReactNode }) {
    const [step, setStep] = useState(0);

    const value: StepContextValue = {
        step,
        nextStep: () => setStep((current) => current + 1),
        prevStep: () => setStep((current) => Math.max(current - 1, 0)),
    };

    return <StepContext.Provider value={value}>{children}</StepContext.Provider>;
}

export function useStep() {
    const context = useContext(StepContext);
    if (!context) {
        throw new Error("useStep must be used inside StepProvider");
    }
    return context;
}
```

## Rules

- Keep the context object private. Consumers use the hook.
- The hook throws a clear error outside its provider. Never return a silent default.
- Change state with functional updates (`setX((current) => ...)`).
- Sensitive values such as passwords never go to `localStorage` or `sessionStorage`.
- Import from the single file: `import { StepProvider, useStep } from "../context/StepContext";`.
