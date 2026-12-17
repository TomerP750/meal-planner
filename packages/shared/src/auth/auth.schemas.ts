import { z } from 'zod';
import { accountSchema, PASSWORD_MAX_LENGTH } from '../account/account.schemas';
import { bodyMeasurementsSchema } from '../body-measurements/body-measurements.schemas';
import { createPlannerSettingsSchema } from '../planner-settings/planner-settings.schemas';
import type { UserDto } from '../users/users.schemas';

// The single all-or-nothing sign-up submit (PRD FR-1): the account, the body
// measurements and the initial planner settings. The web app keeps each wizard
// step's values until the end and sends them together; the API creates the user
// and every row in one transaction, or nothing. After sign-up each part is updated
// on its own.
export const signUpSchema = z.strictObject({
  account: accountSchema,
  bodyMeasurements: bodyMeasurementsSchema,
  plannerSettings: createPlannerSettingsSchema,
});

export type SignUpDto = z.infer<typeof signUpSchema>;

// No minimum here: a password set under an older rule still signs in.
export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email' })),
  password: z.string().min(1, { error: 'Enter your password' }).max(PASSWORD_MAX_LENGTH),
});

export type SignInDto = z.infer<typeof signInSchema>;

/**
 * What sign-in, sign-up and refresh return: a new access token and the signed-in user,
 * so the web app needs no extra GET /users/me. The refresh token travels only in its
 * httpOnly cookie, never in the body.
 */
export type AuthDto = {
  accessToken: string;
  user: UserDto;
};
