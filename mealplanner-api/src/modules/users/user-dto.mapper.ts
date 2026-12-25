import type { UserDto } from '@mealplanner/shared';
import type { UserEntity } from './users.repository';

export function toUserDto(user: UserEntity): UserDto {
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
