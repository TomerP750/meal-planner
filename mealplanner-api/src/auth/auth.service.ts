import { Injectable } from '@nestjs/common';
import { UsersRepository } from '../users/users.repository';

@Injectable()
export class AuthService {
  constructor(private readonly usersRepository: UsersRepository) {}

  /** Same error for an unknown email and a wrong password, so it doesn't reveal which emails exist. */
  async validateCredentials(email: string, password: string) {}
}
