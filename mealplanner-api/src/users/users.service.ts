import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateUserData, UserDto } from './dto/user.dto';
import { UsersRepository } from './users.repository';

// Sign-up is not here: AuthService.signUp creates the user and its rows in one write.
@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  /** The user without passwordHash. 404 if the account no longer exists (deleted while its token was still valid). */
  async getById(userId: string): Promise<UserDto> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateAccount(userId: string, input: UpdateUserData) {}

  async changePassword(userId: string, currentPassword: string, newPassword: string) {}

  async deleteAccount(userId: string) {}
}
