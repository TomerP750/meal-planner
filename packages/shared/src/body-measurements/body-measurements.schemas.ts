import { z } from 'zod';
import { ACTIVITY_LEVELS, EQUATION_OPTIONS } from '../planner/enums';

// Their own resource, apart from the planner settings. All fields are required for
// every user (PRD FR-1).

export const HEIGHT_CM = { min: 120, max: 230 } as const;
export const WEIGHT_KG = { min: 35, max: 250 } as const;
// Mifflin–St Jeor was developed on adults aged 19–78; no extrapolation (PRD FR-3a).
export const AGE_YEARS = { min: 19, max: 78 } as const;

export const bodyMeasurementsSchema = z.strictObject({
  heightCm: z
    .number({ error: 'Enter your height' })
    .min(HEIGHT_CM.min, { error: `Height must be ${HEIGHT_CM.min}–${HEIGHT_CM.max} cm` })
    .max(HEIGHT_CM.max, { error: `Height must be ${HEIGHT_CM.min}–${HEIGHT_CM.max} cm` }),
  weightKg: z
    .number({ error: 'Enter your weight' })
    .min(WEIGHT_KG.min, { error: `Weight must be ${WEIGHT_KG.min}–${WEIGHT_KG.max} kg` })
    .max(WEIGHT_KG.max, { error: `Weight must be ${WEIGHT_KG.min}–${WEIGHT_KG.max} kg` }),
  age: z
    .number({ error: 'Enter your age' })
    .int({ error: 'Age must be a whole number' })
    .min(AGE_YEARS.min, { error: `Age must be ${AGE_YEARS.min}–${AGE_YEARS.max}` })
    .max(AGE_YEARS.max, { error: `Age must be ${AGE_YEARS.min}–${AGE_YEARS.max}` }),
  activityLevel: z.enum(ACTIVITY_LEVELS, { error: 'Choose your activity level' }),
  equationOption: z.enum(EQUATION_OPTIONS, { error: 'Choose an option' }),
});

export type BodyMeasurementsDto = z.infer<typeof bodyMeasurementsSchema>;

// Editing after sign-up: the client sends only what changed, with the same rules.
export const updateBodyMeasurementsSchema = bodyMeasurementsSchema.partial();

export type UpdateBodyMeasurementsDto = z.infer<typeof updateBodyMeasurementsSchema>;
