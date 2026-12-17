import type { UserDto } from '@mealplanner/shared';
import type { User } from '../../generated/prisma/client';

/** Maps a user row (read without passwordHash) to the shared contract, with dates as ISO strings. */
export function toUserDto(user: Omit<User, 'passwordHash'>): UserDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
