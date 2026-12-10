import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { UserDto } from '../users/dto/user.types';
import { UsersRepository } from '../users/users.repository';
import type { SignInInput } from './auth.schemas';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async signIn({ email, password }: SignInInput) {
    const user = await this.validateCredentials(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.tokenService.issue(user.id, { method: 'password', claims: { amr: ['pwd'] } });
  }

  /**
   * The user, or null for a wrong email or password. verify() checks a dummy
   * hash when there is no user, so response time doesn't reveal which emails exist.
   */
  private async validateCredentials(email: string, password: string): Promise<UserDto | null> {
    const found = await this.usersRepository.findByEmailWithPassword(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...user } = found;
    return user;
  }
}
