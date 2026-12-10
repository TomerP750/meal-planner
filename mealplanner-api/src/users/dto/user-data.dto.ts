import type { UserDto } from './user.types';

export interface CreateUserData {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
}

// Allowlist (Pick): new columns stay read-only until added here.
export type UpdateUserData = Partial<
  Pick<UserDto, 'firstName' | 'lastName' | 'email' | 'avatarUrl'>
>;
