import { Injectable } from '@nestjs/common';
import type { UpdateUserData } from './dto/user.dto';
import { UsersRepository } from './users.repository';

// Sign-up is not here: AuthService.signUp creates the user and its rows in one write.
@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getById(userId: string) {}

  async updateAccount(userId: string, input: UpdateUserData) {}

  async changePassword(userId: string, currentPassword: string, newPassword: string) {}

  async deleteAccount(userId: string) {}
}
