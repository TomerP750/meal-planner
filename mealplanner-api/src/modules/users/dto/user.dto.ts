import type { User } from '../../../generated/prisma/client';

// A user without passwordHash: what is safe to send back to the client.
export type UserDto = Omit<User, 'passwordHash'>;

// Allowlist (Pick): new columns stay read-only until added here.
export type UpdateUserData = Partial<
  Pick<UserDto, 'firstName' | 'lastName' | 'email' | 'avatarUrl'>
>;
