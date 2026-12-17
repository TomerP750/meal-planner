import { z } from 'zod';

// The sign-up-only part. Password confirmation is a web-only form concern,
// so it is not part of the shared contract.

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt ignores bytes past 72, so longer passwords would be silently truncated.
export const PASSWORD_MAX_LENGTH = 72;

export const accountSchema = z.strictObject({
  firstName: z.string().trim().min(1, { error: 'Enter your first name' }).max(50),
  lastName: z.string().trim().min(1, { error: 'Enter your last name' }).max(50),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Enter a valid email' }).max(255)),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, {
      error: `Use at least ${PASSWORD_MIN_LENGTH} characters`,
    })
    .max(PASSWORD_MAX_LENGTH, {
      error: `Use at most ${PASSWORD_MAX_LENGTH} characters`,
    }),
});

export type AccountDto = z.infer<typeof accountSchema>;
