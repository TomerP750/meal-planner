import type { User } from '../../../generated/prisma/client';

// Allowlist (Pick): new columns stay read-only until added here.
export type UpdateUserData = Partial<
  Pick<User, 'firstName' | 'lastName' | 'email' | 'avatarUrl'>
>;
