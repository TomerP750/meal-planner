import { Injectable } from '@nestjs/common';
import type { UpdateUserData } from './dto/user-data.dto';
import { UsersRepository } from './users.repository';

// Sign-up is not here: OnboardingService creates the user and its rows in one transaction.
@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getById(userId: string) {}

  async updateAccount(userId: string, input: UpdateUserData) {}

  async changePassword(userId: string, currentPassword: string, newPassword: string) {}

  async deleteAccount(userId: string) {}
}
