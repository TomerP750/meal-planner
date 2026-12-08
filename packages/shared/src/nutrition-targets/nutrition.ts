// Pure nutrition helpers shared by the API and the web app.

export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

// Targets may differ from 4P + 4C + 9F by at most this share of the kcal target (PRD FR-2).
export const MACRO_KCAL_TOLERANCE = 0.1;

/** Approximate calories from macros: kcal = 4P + 4C + 9F. */
export function kcalFromMacros(proteinG: number, carbsG: number, fatG: number): number {
  return (
    KCAL_PER_GRAM.protein * proteinG +
    KCAL_PER_GRAM.carbs * carbsG +
    KCAL_PER_GRAM.fat * fatG
  );
}

/** Fat in grams that makes the macros add up to the kcal target (PRD FR-2). */
export function fatFromKcal(targetKcal: number, proteinG: number, carbsG: number): number {
  return (
    (targetKcal - KCAL_PER_GRAM.protein * proteinG - KCAL_PER_GRAM.carbs * carbsG) /
    KCAL_PER_GRAM.fat
  );
}

/** True when the macros add up to within MACRO_KCAL_TOLERANCE of the kcal target. */
export function macrosMatchKcal(
  targetKcal: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
): boolean {
  const difference = Math.abs(kcalFromMacros(proteinG, carbsG, fatG) - targetKcal);
  return difference <= targetKcal * MACRO_KCAL_TOLERANCE;
}
