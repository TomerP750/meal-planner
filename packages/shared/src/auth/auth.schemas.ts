import { z } from 'zod';
import { PASSWORD_MAX_LENGTH } from '../account/account.schemas';

// No minimum here: a password set under an older rule still signs in.
export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export type SignInInput = z.infer<typeof signInSchema>;
