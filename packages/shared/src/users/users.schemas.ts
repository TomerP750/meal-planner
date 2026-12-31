import { z } from 'zod';
import { accountSchema, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../account/account.schemas';

export const AVATAR_URL_MAX_LENGTH = 2048;

// The avatars bucket in Supabase has the same limits: change both together.
export const AVATAR_CONTENT_TYPES = ['image/jpeg', 'image/png'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

// Every field is optional: the client sends only what changed. Name and email follow
// the sign-up rules; null removes the avatar.
export const updateAccountSchema = accountSchema
  .pick({ firstName: true, lastName: true, email: true })
  .extend({
    avatarUrl: z
      .url({ protocol: /^https?$/, error: 'Enter a valid image link' })
      .max(AVATAR_URL_MAX_LENGTH)
      .nullable(),
  })
  .partial();

export type UpdateAccountDto = z.infer<typeof updateAccountSchema>;

/** What GET and PATCH /api/users/me return: the account without its password hash. Dates are ISO strings. */
export type UserDto = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
  updatedAt: string;
};

export const NEW_PASSWORD_MAX_LENGTH = 16;

const CONTAINS_LETTER = /[A-Za-z]/;
const CONTAINS_DIGIT = /\d/;

const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters` })
  .max(NEW_PASSWORD_MAX_LENGTH, { error: `Use at most ${NEW_PASSWORD_MAX_LENGTH} characters` })
  .regex(CONTAINS_LETTER, { error: 'Include at least one letter' })
  .regex(CONTAINS_DIGIT, { error: 'Include at least one number' });

// Only the new password gets the strength rules. The current one only has to be
// non-empty, so a password set under an older rule can still be replaced.
export const changePasswordSchema = z.strictObject({
  currentPassword: z
    .string()
    .min(1, { error: 'Enter your current password' })
    .max(PASSWORD_MAX_LENGTH),
  newPassword: newPasswordSchema,
  confirmNewPassword: z
    .string()
    .min(1, { error: 'Confirm your new password' })
    .max(NEW_PASSWORD_MAX_LENGTH),
});

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
